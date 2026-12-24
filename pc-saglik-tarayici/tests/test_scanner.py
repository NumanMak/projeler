import json
from datetime import date, timedelta
import subprocess

import psutil
import pytest
import scanner
from scanner import Finding, level_for, scan_basic


def test_level_for_boundaries():
    assert level_for(79, 80, 90) == "iyi"
    assert level_for(80, 80, 90) == "uyari"
    assert level_for(90, 80, 90) == "kritik"


def test_scan_basic_returns_findings():
    result = scan_basic()
    assert result and all(isinstance(f, Finding) for f in result)
    assert all(f.level in {"kritik", "uyari", "iyi"} for f in result)


def test_scan_basic_ram_critical(monkeypatch):
    real = psutil.virtual_memory()
    monkeypatch.setattr(psutil, "virtual_memory", lambda: real._replace(percent=95))
    ram = next(f for f in scan_basic() if f.title == "RAM")
    assert ram.level == "kritik"
    assert ram.fix == "kill"
    assert len(ram.data) <= 5 and all(len(t) == 2 for t in ram.data)


def test_failed_check_becomes_warning(monkeypatch):
    def boom(*a, **k):
        raise OSError("yok")
    monkeypatch.setattr(psutil, "disk_usage", boom)
    disk = next(f for f in scan_basic() if f.title == "Disk")
    assert disk.level == "uyari" and "Kontrol edilemedi" in disk.detail


def test_top5_skips_system_pseudo_processes():
    procs = [("System Idle Process", 0, 999.0), ("System", 4, 500.0),
             ("a.exe", 10, 5.0), ("b.exe", 11, 3.0)]
    text, data = scanner._top5(procs, "%")
    assert data == [("a.exe", 10), ("b.exe", 11)]
    assert "Idle" not in text and "PID 4)" not in text


# --- Görev 3: sistem kontrolleri (gerçek PowerShell/subprocess asla çalışmaz) ---

@pytest.fixture(autouse=True)
def _no_real_subprocess(monkeypatch):
    def boom(*a, **k):
        raise AssertionError("test gerçek subprocess çağırdı")
    monkeypatch.setattr(subprocess, "run", boom)


def test_parse_health():
    assert scanner.parse_health("Disk0|Healthy\nDisk1|Healthy") == "iyi"
    assert scanner.parse_health("Disk0|Healthy\nDisk1|Warning") == "kritik"
    assert scanner.parse_health("Disk0|Unhealthy") == "kritik"
    assert scanner.parse_health("") == "iyi"


def test_parse_json_list_shapes():
    assert scanner.parse_json_list("") == []
    assert scanner.parse_json_list('{"Name":"a"}') == [{"Name": "a"}]
    assert scanner.parse_json_list('[{"Name":"a"},{"Name":"b"}]') == [{"Name": "a"}, {"Name": "b"}]


def test_run_ps_errors_become_runtimeerror(monkeypatch):
    def timeout(*a, **k):
        raise subprocess.TimeoutExpired("powershell", 1)
    monkeypatch.setattr(subprocess, "run", timeout)
    with pytest.raises(RuntimeError):
        scanner.run_ps("Get-Date")
    monkeypatch.setattr(subprocess, "run", lambda *a, **k: subprocess.CompletedProcess(a, 1, b"", b"hata"))
    with pytest.raises(RuntimeError):
        scanner.run_ps("Get-Date")


def test_run_ps_decodes_utf8_and_strips_bom(monkeypatch):
    out = "﻿Güvenlik\n".encode("utf-8")
    monkeypatch.setattr(subprocess, "run", lambda *a, **k: subprocess.CompletedProcess(a, 0, out, b""))
    assert scanner.run_ps("x") == "Güvenlik"


def _fake_ps(monkeypatch, **by_key):
    def fake(cmd, timeout=30):
        for key, val in by_key.items():
            if key in cmd:
                return val
        return ""
    monkeypatch.setattr(scanner, "run_ps", fake)


def test_scan_system_all_checks_fail_gracefully(monkeypatch):
    def boom(cmd, timeout=30):
        raise RuntimeError("powershell yok")
    monkeypatch.setattr(scanner, "run_ps", boom)
    monkeypatch.setattr(scanner.fixer, "list_temp_files", lambda *a, **k: ([], 0))
    result = scanner.scan_system()
    failed = [f for f in result if "Kontrol edilemedi" in f.detail]
    assert len(failed) == 6 and all(f.level == "uyari" for f in failed)


LOC = r"HKU\S-1-5-21-1-2-3\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"


def test_scan_system_findings(monkeypatch):
    startup = json.dumps([{"Name": "Foo", "Command": "foo.exe", "Location": LOC}])
    _fake_ps(monkeypatch,
             PhysicalDisk="Disk0|Warning",
             HotFix='{"d":"2020-01-01"}',
             PnpDevice='{"FriendlyName":"Kötü Aygıt"}',
             SecurityCenter2='{"displayName":"Defender","productState":0}',
             NetFirewallProfile="Domain|True\nPublic|False",
             StartupCommand=startup)
    files = [{"path": "a", "size": 3 * 2**20, "mtime": 0}]
    monkeypatch.setattr(scanner.fixer, "list_temp_files", lambda roots, limit=5000: (files, 1234))
    f = {x.title: x for x in scanner.scan_system()}
    assert f["Disk sağlığı"].level == "kritik"
    assert f["Windows Update"].level == "uyari" and f["Windows Update"].fix == "open_updates"
    assert f["Aygıt sürücüleri"].fix == "open_drivers" and "Kötü Aygıt" in f["Aygıt sürücüleri"].detail
    assert f["Antivirüs"].level == "kritik"  # kayıtlı ürün etkin değil
    assert f["Güvenlik duvarı"].level == "kritik" and "Public" in f["Güvenlik duvarı"].detail
    assert f["Açılış programları"].data == [{"name": "Foo", "command": "foo.exe", "location": LOC}]
    assert f["Açılış programları"].fix == "startup"
    assert f["Geçici dosyalar"].fix == "temp" and "1234 dosya daha" in f["Geçici dosyalar"].detail
    assert f["Geçici dosyalar"].data == scanner.fixer.allowed_roots()


def test_scan_system_healthy_machine(monkeypatch):
    _fake_ps(monkeypatch, PhysicalDisk="Disk0|Healthy", SecurityCenter2='[{"displayName":"Kaspersky","productState":266240}]', HotFix='{"d":"%s"}' % date.today(),
             NetFirewallProfile="Domain|True\nPublic|True")
    monkeypatch.setattr(scanner.fixer, "list_temp_files", lambda *a, **k: ([], 0))
    result = scanner.scan_system()
    assert all(f.level == "iyi" for f in result), [f for f in result if f.level != "iyi"]


def test_update_age_days():
    assert scanner.update_age_days("2026-11-01", date(2026, 11, 18)) == 17


def test_updates_fresh_old_and_unknown(monkeypatch):
    fresh = (date.today() - timedelta(days=5)).isoformat()
    _fake_ps(monkeypatch, HotFix=json.dumps({"d": fresh}))
    f = scanner._updates()
    assert f.level == "iyi" and "5 gün" in f.detail
    _fake_ps(monkeypatch, HotFix='{"d":"2020-01-01"}')
    assert scanner._updates().level == "uyari"
    _fake_ps(monkeypatch, HotFix="")
    with pytest.raises(RuntimeError):  # boş sonuç sessiz iyi olmamalı
        scanner._updates()


def test_antivirus_third_party_active_is_iyi(monkeypatch):
    _fake_ps(monkeypatch, SecurityCenter2='[{"displayName":"Kaspersky","productState":266240},'
                                          '{"displayName":"Defender","productState":393472}]')
    f = scanner._antivirus()
    assert f.level == "iyi" and "Kaspersky" in f.detail


def test_antivirus_none_active_is_kritik(monkeypatch):
    _fake_ps(monkeypatch, SecurityCenter2='{"displayName":"Defender","productState":393216}')
    assert scanner._antivirus().level == "kritik"


def test_antivirus_falls_back_to_defender(monkeypatch):
    def fake(cmd, timeout=30):
        if "SecurityCenter2" in cmd:
            raise RuntimeError("namespace yok")
        return "True|True"
    monkeypatch.setattr(scanner, "run_ps", fake)
    assert scanner._antivirus().level == "iyi"


def test_antivirus_both_fail_is_uyari(monkeypatch):
    def boom(cmd, timeout=30):
        raise RuntimeError("yok")
    monkeypatch.setattr(scanner, "run_ps", boom)
    monkeypatch.setattr(scanner.fixer, "list_temp_files", lambda *a, **k: ([], 0))
    f = next(x for x in scanner.scan_system() if x.title == "Antivirüs")
    assert f.level == "uyari" and "Kontrol edilemedi" in f.detail


def test_drivers_command_only_swallows_no_match(monkeypatch):
    seen = []
    monkeypatch.setattr(scanner, "run_ps", lambda cmd, timeout=30: seen.append(cmd) or "")
    assert scanner._drivers().level == "iyi"
    assert "-ErrorAction Stop" in seen[0] and "NoMatch|NotFound" in seen[0]
    assert "throw" in seen[0] and seen[0].rstrip().endswith("}; exit 0") and "SilentlyContinue" not in seen[0]


def _av_with_defender(monkeypatch, defender_out):
    def fake(cmd, timeout=30):
        if "SecurityCenter2" in cmd:
            return ""
        assert "-ErrorAction Stop" in cmd
        return defender_out
    monkeypatch.setattr(scanner, "run_ps", fake)


@pytest.mark.parametrize("out", ["", "|", "True|", "garbage"])
def test_antivirus_defender_malformed_is_not_kritik(monkeypatch, out):
    _av_with_defender(monkeypatch, out)
    monkeypatch.setattr(scanner.fixer, "list_temp_files", lambda *a, **k: ([], 0))
    f = next(x for x in scanner.scan_system() if x.title == "Antivirüs")
    assert f.level == "uyari" and "Kontrol edilemedi" in f.detail


def test_antivirus_defender_values(monkeypatch):
    _av_with_defender(monkeypatch, "True|True")
    assert scanner._antivirus().level == "iyi"
    _av_with_defender(monkeypatch, "False|False")
    assert scanner._antivirus().level == "kritik"


def test_is_user_run():
    assert scanner.is_user_run(LOC)
    assert scanner.is_user_run(LOC.lower())
    assert not scanner.is_user_run(LOC + "Once")
    assert not scanner.is_user_run(r"HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run")
    assert not scanner.is_user_run(r"HKU\S-1-5-18\SOFTWARE\Microsoft\Windows\CurrentVersion\Run")
    assert not scanner.is_user_run("Startup")
    assert not scanner.is_user_run(None)


def test_startup_mixed_only_user_run_selectable(monkeypatch):
    rows = [{"Name": "M", "Command": "m", "Location": r"HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"},
            {"Name": "U", "Command": "u", "Location": LOC}]
    monkeypatch.setattr(scanner, "run_ps", lambda cmd, timeout=30: json.dumps(rows))
    f = scanner._startup()
    assert f.fix == "startup" and [i["name"] for i in f.data] == ["U"]
    assert "M" in f.detail and "U" in f.detail and "2 açılış programı" in f.detail
    monkeypatch.setattr(scanner, "run_ps", lambda cmd, timeout=30: json.dumps(rows[:1]))
    f = scanner._startup()
    assert f.fix is None and f.data == []
