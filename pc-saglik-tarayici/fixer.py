"""Onaylı düzeltmeler: geçici dosya silme (Geri Dönüşüm Kutusu) ve süreç sonlandırma."""
import getpass
import os
import subprocess
import tempfile
import winreg
from datetime import datetime
from pathlib import Path

import psutil

PROTECTED = {"system", "csrss.exe", "winlogon.exe", "wininit.exe", "services.exe",
             "lsass.exe", "smss.exe", "svchost.exe", "dwm.exe", "msmpeng.exe", "explorer.exe",
             "sihost.exe", "fontdrvhost.exe", "memory compression", "registry", "secure system",
             "idle", "system idle process", "ctfmon.exe", "taskhostw.exe", "runtimebroker.exe",
             "searchhost.exe", "startmenuexperiencehost.exe", "shellexperiencehost.exe",
             "lsaiso.exe", "spoolsv.exe", "wlanext.exe", "dllhost.exe", "conhost.exe",
             "audiodg.exe", "smartscreen.exe", "securityhealthservice.exe", "nissrv.exe"}

# Yollar $args ile gelir, komut metnine gömülmez. $args[0] = '|' ile ayrılmış kökler.
# AllDialogs + DoNothing: Geri Dönüşüm Kutusu kullanılamazsa Windows "kalıcı sil?" diye sorar
# (OnlyErrorDialogs bunu sessizce Evet sayıp kalıcı silerdi).
_PS_SCRIPT = r"""
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName Microsoft.VisualBasic
$roots = $args[0] -split '\|'
for ($i = 1; $i -lt $args.Count; $i++) {
    $f = $args[$i]
    try {
        # silmeden hemen önce yeniden doğrula: kök altında mı, arada reparse point var mı
        $root = $roots | Where-Object { $f.StartsWith($_.TrimEnd([char]92) + [string][char]92, [StringComparison]::OrdinalIgnoreCase) } | Select-Object -First 1
        if (-not $root) { throw 'izinsiz konum (silme öncesi kontrol)' }
        $p = $f
        while ($p.Length -gt $root.Length) {
            if ((Get-Item -LiteralPath $p -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'bağlantı (junction/symlink) içeriyor' }
            $p = [IO.Path]::GetDirectoryName($p)
        }
        [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($f, 'AllDialogs', 'SendToRecycleBin', 'DoNothing')
        if (Test-Path -LiteralPath $f) { throw 'dosya silinmedi (kullanıcı reddetti veya hata)' }
        "OK`t$i"
    } catch { "ERR`t$i`t" + ($_.Exception.Message -replace '\s+', ' ') }
}
"""
_CHUNK = 50  # komut satırı uzunluk sınırı için


def allowed_roots() -> list[Path]:
    env = os.environ.get
    cands = [env("TEMP"), env("TMP"), r"C:\Windows\Temp"]
    local = env("LOCALAPPDATA")
    if local:
        cands += [rf"{local}\Google\Chrome\User Data\Default\Cache",
                  rf"{local}\Microsoft\Edge\User Data\Default\Cache",
                  rf"{local}\Microsoft\Windows\INetCache"]
    home = Path.home().resolve()
    roots = []
    for c in cands:
        if not (c and Path(c).is_dir()):
            continue
        r = Path(c).resolve()
        # sürücü kökü, ev klasörü veya onun üst klasörü: yanlış ayarlı TEMP silme alanını genişletmesin
        if r == Path(r.anchor) or home.is_relative_to(r) or r in roots:
            continue
        roots.append(r)
    return roots


def _is_link(p: Path) -> bool:
    return p.is_symlink() or p.is_junction()


def is_allowed(path: Path, roots: list[Path]) -> bool:
    try:
        resolved = path.resolve()
        for root in (r.resolve() for r in roots):
            if not resolved.is_relative_to(root):
                continue
            # root altındaki hiçbir bileşen sembolik bağlantı/junction olmamalı
            for p in (path, *path.parents):
                if p.resolve() == root:
                    return True
                if _is_link(p):
                    return False
            return False
    except (OSError, RuntimeError):
        return False
    return False


def list_temp_files(roots: list[Path], limit: int = 5000) -> tuple[list[dict], int]:
    out, hidden = [], 0
    for root in roots:
        for dirpath, dirs, names in os.walk(root, followlinks=False):
            dirs[:] = [d for d in dirs if not _is_link(Path(dirpath) / d)]  # junction/symlink içine girme
            for n in names:
                if len(out) >= limit:
                    hidden += 1  # stat yok: sadece say
                    continue
                p = Path(dirpath) / n
                try:
                    st = p.lstat()
                except OSError:
                    continue
                if _is_link(p) or not is_allowed(p, [root]):
                    continue
                out.append({"path": p, "size": st.st_size, "mtime": st.st_mtime})
    return out, hidden


def delete_to_recycle(paths: list[Path], roots: list[Path]) -> dict:
    deleted, skipped, todo = [], [], []
    for p in paths:
        if is_allowed(p, roots):
            todo.append(p)
        else:
            skipped.append((p, "izinsiz konum"))
    with tempfile.TemporaryDirectory() as d:
        script = Path(d) / "del.ps1"
        script.write_text(_PS_SCRIPT, encoding="utf-8-sig")
        for i in range(0, len(todo), _CHUNK):
            chunk = todo[i:i + _CHUNK]
            res = {}
            try:
                r = subprocess.run(
                    ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
                     "-File", str(script), "|".join(str(r.resolve()) for r in roots), *(str(p.resolve()) for p in chunk)],
                    capture_output=True, timeout=900, creationflags=0x08000000)
                for line in r.stdout.decode("utf-8", "replace").splitlines():
                    parts = line.split("\t", 2)
                    if len(parts) >= 2 and parts[1].isdigit():
                        res[int(parts[1]) - 1] = parts  # PS indeksi 1den baslar (0 = kokler)
            except (OSError, subprocess.SubprocessError) as e:
                res = {j: ["ERR", str(j), f"PowerShell çalışmadı: {e}"] for j in range(len(chunk))}
            for j, p in enumerate(chunk):
                parts = res.get(j)
                if parts and parts[0] == "OK":
                    deleted.append(p)
                else:
                    skipped.append((p, parts[2] if parts and len(parts) > 2 else "bilinmeyen hata"))
    for p in deleted:
        log("temp sil", f"silindi (Geri Dönüşüm Kutusu istendi): {p}")
    for p, why in skipped:
        log("temp sil", f"atlandı: {p} ({why})")
    return {"deleted": deleted, "skipped": skipped}


LOG_PATH = Path(__file__).resolve().parent / "log.txt"  # çalışma klasöründen bağımsız


def log(action: str, result: str, path: Path | None = None) -> None:
    with open(path or LOG_PATH, "a", encoding="utf-8") as f:
        f.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} | {action} | {result}\n")


def _owned_by_me(pid: int) -> bool:
    try:
        owner = psutil.Process(pid).username()
    except Exception:  # okunamıyorsa sahibi bilinmiyor: kapatılamaz
        return False
    domain, _, user = owner.rpartition("\\")
    mine = os.environ.get("USERDOMAIN", "")
    return user.lower() == getpass.getuser().lower() and (not domain or not mine or domain.lower() == mine.lower())


def killable(proc_name: str, pid: int) -> bool:
    return (proc_name.lower() not in PROTECTED and pid != os.getpid() and pid not in (0, 4)
            and _owned_by_me(pid))


def kill_process(pid: int, expected_name: str | None = None) -> str:
    try:
        proc = psutil.Process(pid)
        name = proc.name()
        if expected_name is not None and name.lower() != expected_name.lower():
            # PID başka bir sürece geçmiş olabilir; onaylanan süreç bu değil
            msg = (f"PID {pid} artık {expected_name} değil ({name}); "
                   "yanlış süreç kapanmasın diye sonlandırılmadı")
        elif not killable(name, pid):
            msg = f"{name} (PID {pid}) sonlandırmaya izin yok"
        else:
            proc.terminate()
            msg = f"{name} (PID {pid}) sonlandırıldı"
    except (psutil.NoSuchProcess, psutil.AccessDenied) as e:
        msg = f"PID {pid} sonlandırılamadı: {type(e).__name__}"
    log("süreç sonlandır", msg)
    return msg


_SFC_LAUNCH_FAILED = 9009  # özel başlatma-hatası işareti (PowerShell catch/null kontrolü): sfc hiç başlamadı; gerçek sfc kodu değil
_SFC_CMD = ("try { $p = Start-Process sfc -ArgumentList '/scannow' -Verb RunAs -Wait -PassThru -ErrorAction Stop; "
            f"if ($null -eq $p) {{ exit {_SFC_LAUNCH_FAILED} }}; exit $p.ExitCode }} catch {{ [Console]::Error.WriteLine($_.Exception.Message); "
            f"exit {_SFC_LAUNCH_FAILED} }}")


def run_sfc() -> str:
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-Command", _SFC_CMD],
                           capture_output=True, timeout=3600, creationflags=0x08000000)
        if r.returncode == _SFC_LAUNCH_FAILED:
            why = r.stderr.decode("utf-8", "replace").strip()
            msg = "sfc başlatılamadı (yönetici izni verilmemiş olabilir)" + (f": {why}" if why else "")
        else:
            msg = f"sfc tamamlandı (çıkış kodu {r.returncode}); ayrıntı için CBS.log"
    except subprocess.TimeoutExpired:
        msg = "sfc: zaman aşımı; sfc arka planda sürüyor olabilir"
    except (OSError, subprocess.SubprocessError) as e:
        msg = f"sfc başlatılamadı: {e}"
    log("sfc /scannow", msg)
    return msg


_RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"


def disable_startup(name: str) -> str:
    """Yalnızca HKCU Run değerini siler; komut satırı geri yüklemek için log'a yazılır."""
    if not name.strip() or "\\" in name or "/" in name:
        msg = "geçersiz başlangıç adı"
        log("startup devre dışı", f"{msg}: {name!r}")
        return msg
    try:
        key = winreg.OpenKey(winreg.HKEY_CURRENT_USER, _RUN_KEY, 0,
                             winreg.KEY_READ | winreg.KEY_SET_VALUE)
        try:
            found, i = None, 0
            while True:
                try:
                    vname, command, _t = winreg.EnumValue(key, i)
                except OSError:
                    break
                if vname.lower() == name.lower():
                    found = (vname, command)
                    break
                i += 1
            if found is None:
                msg = (f"{name} kullanıcı başlangıç kaydında bulunamadı; makine geneli veya "
                       "klasör tabanlı bir başlangıç öğesi olabilir, bu araç onları değiştirmez")
            else:
                log("startup devre dışı", f"{found[0]} = {found[1]}")
                winreg.DeleteValue(key, found[0])
                msg = f"{found[0]} başlangıçtan devre dışı bırakıldı"
        finally:
            winreg.CloseKey(key)
    except OSError as e:
        msg = f"{name} devre dışı bırakılamadı, hata: {e}"
    log("startup devre dışı", msg)
    return msg


_SETTINGS = {"open_updates": "ms-settings:windowsupdate", "open_drivers": "devmgmt.msc"}


def open_settings(kind: str) -> None:
    target = _SETTINGS.get(kind)
    if target is None:
        raise ValueError(f"bilinmeyen ayar türü: {kind}")
    log("ayar aç", f"{kind} -> {target}")
    os.startfile(target)
