"""Salt okunur tarama: RAM, CPU, disk."""
import json
import re
import subprocess
from dataclasses import dataclass
from datetime import date

import psutil

import fixer


@dataclass
class Finding:
    title: str
    level: str  # kritik | uyari | iyi
    detail: str
    fix: str | None = None  # None|temp|kill|startup|sfc|open_updates|open_drivers
    data: object = None


def level_for(value: float, warn: float, crit: float) -> str:
    if value >= crit:
        return "kritik"
    return "uyari" if value >= warn else "iyi"


def _top5(procs: list[tuple[str, int, float]], unit: str) -> tuple[str, list[tuple[str, int]]]:
    # PID 0 (System Idle) ve 4 (System) sonlandırılamaz; listeye girmesin
    procs = [p for p in procs if p[1] not in (0, 4)]
    top = sorted(procs, key=lambda p: p[2], reverse=True)[:5]
    text = "\n".join(f"{n} (PID {pid}): {v:.1f}{unit}" for n, pid, v in top)
    return text, [(n, pid) for n, pid, _ in top]


def _collect(value_of) -> list[tuple[str, int, float]]:
    out = []
    for p in psutil.process_iter(["name", "pid"]):
        try:
            out.append((p.info["name"] or "?", p.info["pid"], value_of(p)))
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    return out


def _with_procs(title, percent, warn, crit, label, procs_fn, unit) -> Finding:
    level = level_for(percent, warn, crit)
    head = f"{label} kullanımı %{percent:.0f}"
    if level == "iyi":
        return Finding(title, level, head)
    text, data = _top5(procs_fn(), unit)
    return Finding(title, level, f"{head}\nEn çok tüketen süreçler:\n{text}", "kill", data)


def _ram() -> Finding:
    pct = psutil.virtual_memory().percent
    return _with_procs("RAM", pct, 80, 90, "Bellek",
                       lambda: _collect(lambda p: p.memory_info().rss / 2**20), " MB")


def _cpu() -> Finding:
    procs = list(psutil.process_iter(["name", "pid"]))
    for p in procs:  # cpu_percent ilk çağrıda 0 döner; ölçüm penceresini başlat
        try:
            p.cpu_percent(None)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
    pct = psutil.cpu_percent(interval=1)  # aynı 1 sn'lik pencere
    def sample():
        out = []
        for p in procs:
            try:
                out.append((p.info["name"] or "?", p.info["pid"], p.cpu_percent(None)))
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        return out
    return _with_procs("CPU", pct, 80, 95, "İşlemci", sample, "%")


def _disk() -> Finding:
    pct = psutil.disk_usage("C:\\").percent
    level = level_for(pct, 80, 90)
    return Finding("Disk", level, f"C: sürücüsü %{pct:.0f} dolu")


def scan_basic() -> list[Finding]:
    results = []
    for title, check in (("RAM", _ram), ("CPU", _cpu), ("Disk", _disk)):
        try:
            results.append(check())
        except Exception as e:  # tek kontrol başarısız olsa da tarama sürer
            results.append(Finding(title, "uyari", f"Kontrol edilemedi: {e}"))
    return results


# --- Sistem kontrolleri: yalnızca okuma (Get-*) sorguları; PC'de hiçbir şey değişmez ---

def run_ps(cmd: str, timeout: int = 30) -> str:
    full = "[Console]::OutputEncoding=[Text.Encoding]::UTF8; " + cmd
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", full],
                           capture_output=True, timeout=timeout,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except (subprocess.TimeoutExpired, OSError) as e:
        raise RuntimeError(f"PowerShell çalışmadı: {e}") from e
    if r.returncode != 0:
        raise RuntimeError(r.stderr.decode("utf-8", "replace").strip() or f"çıkış kodu {r.returncode}")
    return r.stdout.decode("utf-8-sig", "replace").strip()


def _lines(output: str) -> list[str]:
    return [ln.strip() for ln in output.splitlines() if ln.strip()]


def parse_health(output: str) -> str:
    """Satırlar 'Ad|Durum'; Healthy dışı herhangi bir durum kritik."""
    bad = [ln for ln in _lines(output) if ln.rsplit("|", 1)[-1].strip() != "Healthy"]
    return "kritik" if bad else "iyi"


def parse_json_list(output: str) -> list[dict]:
    if not output.strip():
        return []
    data = json.loads(output)  # tek nesne ve dizi aynı biçime getirilir
    return data if isinstance(data, list) else [data]


def _disk_health() -> Finding:
    out = run_ps("Get-PhysicalDisk | ForEach-Object { \"$($_.FriendlyName)|$($_.HealthStatus)\" }")
    if parse_health(out) == "iyi":
        return Finding("Disk sağlığı", "iyi", "Diskler sağlıklı görünüyor")
    return Finding("Disk sağlığı", "kritik", "Sağlıksız disk (yedek alın):\n" + "\n".join(
        ln for ln in _lines(out) if not ln.endswith("|Healthy")))


def update_age_days(installed: str, today: date) -> int:
    return (today - date.fromisoformat(installed)).days


def _updates() -> Finding:
    # Get-HotFix hızlıdır (COM arama 60 sn'yi aşıyordu); en yeni InstalledOn'u alır
    out = run_ps("Get-HotFix | Where-Object { $_.InstalledOn } | Sort-Object InstalledOn -Descending"
                 " | Select-Object -First 1 @{n='d';e={$_.InstalledOn.ToString('yyyy-MM-dd')}}"
                 " | ConvertTo-Json -Compress", timeout=20)
    rows = parse_json_list(out)
    if not rows:
        raise RuntimeError("yüklü güncelleme kaydı bulunamadı")
    days = update_age_days(rows[0]["d"], date.today())
    if days <= 60:
        return Finding("Windows Update", "iyi", f"Son güncelleme {days} gün önce yüklendi")
    return Finding("Windows Update", "uyari",
                   f"Son güncelleme {days} gün önce yüklendi; bekleyen güncellemeler olabilir", "open_updates")


def _drivers() -> Finding:
    # yalnızca "eşleşme yok" boş sonuçtur; başka hata çıkış kodunu bozar -> Kontrol edilemedi
    out = run_ps("try { Get-PnpDevice -Status ERROR -ErrorAction Stop | Select-Object FriendlyName"
                 " | ConvertTo-Json -Compress } catch { if ($_.FullyQualifiedErrorId -notmatch"
                 " 'NoMatch|NotFound') { throw } }; exit 0")
    names = [d.get("FriendlyName") or "?" for d in parse_json_list(out)]
    if not names:
        return Finding("Aygıt sürücüleri", "iyi", "Aygıt Yöneticisi'nde hata yok")
    return Finding("Aygıt sürücüleri", "uyari", "Hatalı aygıtlar:\n" + "\n".join(names), "open_drivers")


def _antivirus() -> Finding:
    try:  # üçüncü taraf antivirüsü de görmek için SecurityCenter2 önce
        out = run_ps("Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct"
                     " | Select-Object displayName,productState | ConvertTo-Json -Compress")
        products = parse_json_list(out)
    except (RuntimeError, ValueError):
        products = []
    if products:
        active = [p.get("displayName") or "?" for p in products if int(p.get("productState") or 0) & 0x1000]
        if active:
            return Finding("Antivirüs", "iyi", "Antivirüs etkin: " + ", ".join(active))
        return Finding("Antivirüs", "kritik", "Kayıtlı antivirüs etkin değil")
    out = run_ps("$s=Get-MpComputerStatus -ErrorAction Stop; \"$($s.AntivirusEnabled)|$($s.RealTimeProtectionEnabled)\"")
    parts = [x.strip() for x in out.split("|")]
    if len(parts) != 2 or any(x not in ("True", "False") for x in parts):
        raise RuntimeError(f"Defender çıktısı anlaşılamadı: {out!r}")  # kritik değil, Kontrol edilemedi
    av, rt = parts
    if av.strip() == "True" and rt.strip() == "True":
        return Finding("Antivirüs", "iyi", "Antivirüs etkin: Windows Defender")
    return Finding("Antivirüs", "kritik", "Antivirüs veya gerçek zamanlı koruma kapalı")


def _firewall() -> Finding:
    out = run_ps("Get-NetFirewallProfile | ForEach-Object { \"$($_.Name)|$($_.Enabled)\" }")
    off = [ln.split("|")[0] for ln in _lines(out) if not ln.endswith("|True")]
    if not off:
        return Finding("Güvenlik duvarı", "iyi", "Güvenlik duvarı açık")
    return Finding("Güvenlik duvarı", "kritik", "Güvenlik duvarı kapalı: " + ", ".join(off))


_HKCU_RUN = re.compile(r"^HKU\\S-1-5-21-[\d-]+\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run$", re.I)


def is_user_run(location: str | None) -> bool:
    """Yalnızca fixer.disable_startup'ın değiştirebildiği HKCU Run kaydı."""
    return bool(location and _HKCU_RUN.match(location))


def _startup() -> Finding:
    out = run_ps("Get-CimInstance Win32_StartupCommand | Select-Object Name,Command,Location"
                 " | ConvertTo-Json -Compress")
    items = [{"name": d.get("Name"), "command": d.get("Command"), "location": d.get("Location")}
             for d in parse_json_list(out)]
    level = level_for(len(items), 10, 20)
    detail = f"{len(items)} açılış programı"
    if items:
        detail += ":\n" + "\n".join(i["name"] or "?" for i in items[:10])
    mine = [i for i in items if is_user_run(i["location"])]  # yalnızca değiştirilebilenler seçilebilir
    return Finding("Açılış programları", level, detail, "startup" if mine else None, mine)


def _temp() -> Finding:
    roots = fixer.allowed_roots()
    files, hidden = fixer.list_temp_files(roots, limit=5000)
    gb = sum(f["size"] for f in files) / 2**30
    detail = f"Geçici dosyalar: {gb:.2f} GB ({len(files)} dosya)"
    if hidden:
        detail += f" ve {hidden} dosya daha"
    return Finding("Geçici dosyalar", level_for(gb, 1, 5), detail, "temp" if files else None, roots)


def scan_system() -> list[Finding]:
    results = []
    for title, check in (("Disk sağlığı", _disk_health), ("Windows Update", _updates),
                         ("Aygıt sürücüleri", _drivers), ("Antivirüs", _antivirus),
                         ("Güvenlik duvarı", _firewall), ("Açılış programları", _startup),
                         ("Geçici dosyalar", _temp)):
        try:
            results.append(check())
        except Exception as e:  # tek kontrol başarısız olsa da tarama sürer
            results.append(Finding(title, "uyari", f"Kontrol edilemedi: {e}"))
    return results
