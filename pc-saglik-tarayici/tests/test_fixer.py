import _winapi
import os
import subprocess
import sys
from pathlib import Path

import pytest

import fixer



@pytest.fixture(autouse=True)
def _cwd_tmp(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(fixer, "LOG_PATH", tmp_path / "log.txt")  # log.txt repoya değil tmp'ye yazılsın


def test_is_allowed_inside_root(tmp_path):
    f = tmp_path / "a.txt"
    f.write_text("x")
    assert fixer.is_allowed(f, [tmp_path])


def test_is_allowed_rejects_prefix_sibling(tmp_path):
    root = tmp_path / "Temp"
    evil = tmp_path / "Temp_evil"
    root.mkdir()
    evil.mkdir()
    (evil / "a.txt").write_text("x")
    assert not fixer.is_allowed(evil / "a.txt", [root])


def test_is_allowed_rejects_outside():
    assert not fixer.is_allowed(Path(r"C:\Windows\System32\cmd.exe"), [Path(os.environ["TEMP"])])


def test_is_allowed_rejects_dotdot(tmp_path):
    root = tmp_path / "root"
    root.mkdir()
    (tmp_path / "x").write_text("x")
    assert not fixer.is_allowed(root / ".." / "x", [root])


def test_is_allowed_rejects_junction_inside_root(tmp_path):
    root, outside = tmp_path / "root", tmp_path / "outside"
    root.mkdir()
    outside.mkdir()
    (outside / "a.txt").write_text("x")
    _winapi.CreateJunction(str(outside), str(root / "j"))  # subprocess yok
    assert not fixer.is_allowed(root / "j" / "a.txt", [root])


def test_list_temp_files_limit(tmp_path):
    for i in range(7):
        (tmp_path / f"f{i}.txt").write_text("x")
    files, hidden = fixer.list_temp_files([tmp_path], limit=5)
    assert len(files) == 5 and hidden == 2
    assert set(files[0]) == {"path", "size", "mtime"}


def fake_owner(monkeypatch, owner):
    class P:
        def __init__(self, pid):
            pass

        def username(self):
            if isinstance(owner, Exception):
                raise owner
            return owner
    monkeypatch.setattr(fixer.psutil, "Process", P)
    monkeypatch.setattr(fixer.getpass, "getuser", lambda: "Numan")
    monkeypatch.setenv("USERDOMAIN", "PC1")


def test_killable_rejects_protected(monkeypatch):
    fake_owner(monkeypatch, "PC1\\Numan")
    assert not fixer.killable("csrss.exe", 4)
    assert not fixer.killable("CSRSS.EXE", 4000)
    assert not fixer.killable("notepad.exe", os.getpid())
    assert fixer.killable("notepad.exe", os.getpid() + 1)


@pytest.mark.parametrize("name", ["svchost.exe", "SVCHOST.EXE", "dwm.exe", "MsMpEng.exe", "explorer.exe",
                                  "Memory Compression", "Registry", "System Idle Process", "conhost.exe",
                                  "SecurityHealthService.exe", "NisSrv.exe"])
def test_killable_rejects_system_names(monkeypatch, name):
    fake_owner(monkeypatch, "PC1\\Numan")
    assert not fixer.killable(name, 1234)


def test_killable_owner_rules(monkeypatch):
    fake_owner(monkeypatch, "PC1\\Numan")
    assert fixer.killable("notepad.exe", 1234)
    fake_owner(monkeypatch, "pc1\\NUMAN")
    assert fixer.killable("notepad.exe", 1234)
    fake_owner(monkeypatch, "NT AUTHORITY\\SYSTEM")
    assert not fixer.killable("notepad.exe", 1234)
    fake_owner(monkeypatch, "PC1\\Baska")
    assert not fixer.killable("notepad.exe", 1234)
    fake_owner(monkeypatch, "OTHERDOM\\Numan")
    assert not fixer.killable("notepad.exe", 1234)
    fake_owner(monkeypatch, fixer.psutil.AccessDenied())
    assert not fixer.killable("notepad.exe", 1234)


def test_kill_process_refuses_protected_and_self(monkeypatch):
    class P:  # gerçek psutil.Process yok: regresyon pytest'i öldürmesin
        def __init__(self, pid):
            self.pid = pid

        def name(self):
            return "python.exe"

        def username(self):
            return "PC1\\Numan"

        def terminate(self):
            raise AssertionError("kendi süreci sonlandırılmaya çalışıldı")
    monkeypatch.setattr(fixer.psutil, "Process", P)
    monkeypatch.setattr(fixer.getpass, "getuser", lambda: "Numan")
    assert fixer.kill_process(os.getpid()) == f"python.exe (PID {os.getpid()}) sonlandırmaya izin yok"


def test_list_temp_files_prunes_junctions(tmp_path):
    root, outside = tmp_path / "root", tmp_path / "outside"
    root.mkdir()
    outside.mkdir()
    (root / "ok.txt").write_text("x")
    (outside / "secret.txt").write_text("x")
    _winapi.CreateJunction(str(outside), str(root / "j"))
    _winapi.CreateJunction(str(root), str(root / "loop"))  # döngü
    files, hidden = fixer.list_temp_files([root])
    assert [f["path"].name for f in files] == ["ok.txt"] and hidden == 0


def test_allowed_roots_drops_dangerous(tmp_path, monkeypatch):
    home = tmp_path / "home" / "u"
    good = home / "AppData" / "Temp"
    good.mkdir(parents=True)
    monkeypatch.setattr(fixer.Path, "home", classmethod(lambda cls: home))
    monkeypatch.setenv("LOCALAPPDATA", "")
    for env, bad in (("TEMP", tmp_path / "home"), ("TMP", home)):
        monkeypatch.setenv("TEMP", str(good))
        monkeypatch.setenv("TMP", str(good))
        monkeypatch.setenv(env, str(bad))
        roots = fixer.allowed_roots()
        assert bad.resolve() not in roots and good.resolve() in roots
    monkeypatch.setenv("TEMP", "C:\\")
    monkeypatch.setenv("TMP", str(good))
    assert Path("C:\\") not in fixer.allowed_roots()


def test_delete_skips_disallowed(tmp_path):
    root = tmp_path / "root"
    root.mkdir()
    victim = tmp_path / "victim.txt"
    victim.write_text("x")
    res = fixer.delete_to_recycle([victim], [root])
    assert res["deleted"] == [] and res["skipped"] == [(victim, "izinsiz konum")]
    assert victim.exists()


class FakeRun:
    """subprocess.run yerine: gerçek PowerShell/Geri Dönüşüm Kutusu asla çalışmaz."""
    def __init__(self, fail=()):
        self.calls, self.fail = [], set(fail)

    def __call__(self, args, **kw):
        self.calls.append(args)
        files = args[args.index("-File") + 3:]  # script, roller, sonra dosyalar
        out = "".join(
            (f"ERR\t{i}\tkilitli\n" if f in self.fail else f"OK\t{i}\n")
            for i, f in enumerate(files, 1))
        return subprocess.CompletedProcess(args, 0, out.encode("utf-8"), b"")


@pytest.fixture(autouse=True)
def _no_real_powershell(monkeypatch):
    def boom(*a, **k):
        raise AssertionError("test gerçek subprocess çağırdı")
    monkeypatch.setattr(fixer.subprocess, "run", boom)
    monkeypatch.setattr(fixer.subprocess, "Popen", boom)
    monkeypatch.setattr(fixer.os, "startfile", boom, raising=False)
    monkeypatch.setattr(fixer.winreg, "OpenKey", boom)  # gerçek kayıt defterine asla dokunma


def test_delete_passes_resolved_paths_as_args_and_parses_results(tmp_path, monkeypatch):
    names = ["test dosyası [1].txt", "şğü ç's $x `y`.txt", "locked.txt"]
    paths = [tmp_path / n for n in names]
    for q in paths:
        q.write_text("x")
    fake = FakeRun(fail={str(paths[2].resolve())})
    monkeypatch.setattr(fixer.subprocess, "run", fake)
    res = fixer.delete_to_recycle(paths, [tmp_path])
    assert res["deleted"] == paths[:2]
    assert [(q, w) for q, w in res["skipped"]] == [(paths[2], "kilitli")]
    args = fake.calls[0]
    assert args[-3:] == [str(q.resolve()) for q in paths]  # dosya adları argüman, komut metninde değil
    assert str(tmp_path.resolve()) in args  # kök de argüman
    assert not any(n in " ".join(args[:args.index("-File") + 2]) for n in names)


def test_delete_runner_failure_skips_everything(tmp_path, monkeypatch):
    f = tmp_path / "a.txt"
    f.write_text("x")
    def broken(*a, **k):
        raise OSError("yok")
    monkeypatch.setattr(fixer.subprocess, "run", broken)
    res = fixer.delete_to_recycle([f], [tmp_path])
    assert res["deleted"] == [] and len(res["skipped"]) == 1


def test_delete_junction_rejected_before_runner(tmp_path, monkeypatch):
    root, outside = tmp_path / "root", tmp_path / "outside"
    root.mkdir()
    outside.mkdir()
    (outside / "a.txt").write_text("x")
    _winapi.CreateJunction(str(outside), str(root / "j"))  # subprocess yok
    fake = FakeRun()
    monkeypatch.setattr(fixer.subprocess, "run", fake)
    res = fixer.delete_to_recycle([root / "j" / "a.txt"], [root])
    assert res["deleted"] == [] and fake.calls == []
    assert res["skipped"][0][1] == "izinsiz konum" and (outside / "a.txt").exists()


def test_log_appends_line(tmp_path):
    f = tmp_path / "log.txt"
    fixer.log("a", "b", f)
    fixer.log("c", "d", f)
    lines = f.read_text(encoding="utf-8").splitlines()
    assert len(lines) == 2 and lines[0].endswith("| a | b")


def test_script_never_permanently_deletes_silently():
    assert "AllDialogs" in fixer._PS_SCRIPT and "OnlyErrorDialogs" not in fixer._PS_SCRIPT
    assert "SendToRecycleBin" in fixer._PS_SCRIPT


def test_script_rechecks_root_and_reparse_point_before_delete():
    s = fixer._PS_SCRIPT
    assert s.index("ReparsePoint") < s.index("DeleteFile") and "StartsWith" in s


# --- Görev 4: sfc, başlangıç kaydı, ayarlar ---

def _logs():
    return Path("log.txt").read_text(encoding="utf-8")


def _fake_run(monkeypatch, returncode=0, exc=None, stderr=b""):
    calls = []
    def run(args, **kw):
        calls.append((args, kw))
        if exc:
            raise exc
        return subprocess.CompletedProcess(args, returncode, b"", stderr)
    monkeypatch.setattr(fixer.subprocess, "run", run)
    return calls


def test_run_sfc_command_and_flags(monkeypatch):
    calls = _fake_run(monkeypatch)
    fixer.run_sfc()
    args, kw = calls[0]
    assert args[:3] == ["powershell", "-NoProfile", "-Command"] and len(args) == 4
    cmd = args[3]
    for part in ("Start-Process sfc", "-ArgumentList '/scannow'", "-Verb RunAs", "-Wait",
                 "-PassThru", "catch", "exit 9009"):
        assert part in cmd
    i = [cmd.index(x) for x in ("Start-Process", "-ErrorAction Stop", "$null -eq $p", "exit $p.ExitCode")]
    assert i == sorted(i)
    assert kw == {"capture_output": True, "timeout": 3600, "creationflags": 0x08000000}


@pytest.mark.parametrize("code", [0, 2])
def test_run_sfc_reports_real_exit_code(monkeypatch, code):
    _fake_run(monkeypatch, returncode=code)
    msg = fixer.run_sfc()
    assert msg == f"sfc tamamlandı (çıkış kodu {code}); ayrıntı için CBS.log"
    assert "onarıldı" not in msg and "sorun yok" not in msg
    assert msg in _logs()


def test_run_sfc_launch_failure_includes_stderr_and_hedges(monkeypatch):
    _fake_run(monkeypatch, returncode=fixer._SFC_LAUNCH_FAILED,
              stderr="Kullanıcı işlemi iptal etti".encode("utf-8"))
    msg = fixer.run_sfc()
    assert msg.startswith("sfc başlatılamadı (yönetici izni verilmemiş olabilir)")
    assert "Kullanıcı işlemi iptal etti" in msg and msg in _logs()


def test_run_sfc_launch_failure_empty_stderr_no_dangling_colon(monkeypatch):
    _fake_run(monkeypatch, returncode=fixer._SFC_LAUNCH_FAILED)
    assert fixer.run_sfc() == "sfc başlatılamadı (yönetici izni verilmemiş olabilir)"


def test_run_sfc_timeout_not_success(monkeypatch):
    _fake_run(monkeypatch, exc=subprocess.TimeoutExpired("powershell", 3600))
    msg = fixer.run_sfc()
    assert "zaman aşımı" in msg and "arka planda" in msg
    assert "zaman aşımı" in _logs()


def test_run_sfc_os_error_never_raises(monkeypatch):
    _fake_run(monkeypatch, exc=OSError("powershell yok"))
    msg = fixer.run_sfc()
    assert msg == "sfc başlatılamadı: powershell yok" and msg in _logs()


class FakeReg:
    """winreg yerine: sadece HKCU Run anahtarı, bellekte."""
    HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE = "HKCU", "HKLM"
    KEY_READ, KEY_SET_VALUE = 1, 2

    def __init__(self, values, fail_delete=False):
        self.values, self.opened, self.deleted, self.fail_delete = dict(values), [], [], fail_delete

    def OpenKey(self, root, sub, reserved=0, access=0):
        self.opened.append((root, sub))
        return "KEY"

    def EnumValue(self, key, i):
        items = list(self.values.items())
        if i >= len(items):
            raise OSError("bitti")
        return items[i][0], items[i][1], 1

    def DeleteValue(self, key, name):
        if self.fail_delete:
            raise PermissionError("erişim reddedildi")
        self.deleted.append(name)
        del self.values[name]

    def CloseKey(self, key):
        pass


RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"


def test_disable_startup_deletes_exact_value_and_logs_command(monkeypatch):
    reg = FakeReg({"OneDrive": r"C:\od.exe /bg", "Spotify": r"C:\sp.exe"})
    monkeypatch.setattr(fixer, "winreg", reg)
    msg = fixer.disable_startup("spotify")  # büyük/küçük harf fark etmez
    assert reg.opened == [("HKCU", RUN_KEY)]
    assert reg.deleted == ["Spotify"] and "OneDrive" in reg.values
    assert "devre dışı" in msg
    assert r"Spotify = C:\sp.exe" in _logs()


def test_disable_startup_not_found_changes_nothing(monkeypatch):
    reg = FakeReg({"OneDrive": "x"})
    monkeypatch.setattr(fixer, "winreg", reg)
    msg = fixer.disable_startup("yok-boyle-bir")
    assert "bulunamadı" in msg and reg.deleted == [] and "OneDrive" in reg.values
    assert "bulunamadı" in _logs()


@pytest.mark.parametrize("bad", ["", "  ", "a\\b", "a/b", "..\\x"])
def test_disable_startup_rejects_bad_names_without_registry(monkeypatch, bad):
    reg = FakeReg({"OneDrive": "x"})
    monkeypatch.setattr(fixer, "winreg", reg)
    assert "geçersiz" in fixer.disable_startup(bad)
    assert reg.opened == [] and reg.deleted == []


def test_disable_startup_os_error_returns_message(monkeypatch):
    reg = FakeReg({"A": "x"}, fail_delete=True)
    monkeypatch.setattr(fixer, "winreg", reg)
    msg = fixer.disable_startup("A")
    assert "hata" in msg.lower() and "A" in reg.values


def test_open_settings_dispatch(monkeypatch):
    opened = []
    monkeypatch.setattr(fixer.os, "startfile", opened.append, raising=False)
    assert fixer.open_settings("open_updates") is None
    fixer.open_settings("open_drivers")
    assert opened == ["ms-settings:windowsupdate", "devmgmt.msc"]
    assert "open_drivers" in _logs()


def test_open_settings_unknown_kind_raises(monkeypatch):
    opened = []
    monkeypatch.setattr(fixer.os, "startfile", opened.append, raising=False)
    with pytest.raises(ValueError):
        fixer.open_settings("format_c")
    assert opened == []


def test_log_default_path_is_cwd_independent(tmp_path, monkeypatch):
    assert fixer.LOG_PATH.is_absolute()
    monkeypatch.undo()
    assert fixer.LOG_PATH == Path(fixer.__file__).resolve().parent / "log.txt"


def test_log_writes_to_log_path(tmp_path, monkeypatch):
    monkeypatch.setattr(fixer, "LOG_PATH", tmp_path / "sub.txt")
    fixer.log("a", "b")
    assert "| a | b" in (tmp_path / "sub.txt").read_text(encoding="utf-8")


class _FakeProc:
    def __init__(self, name):
        self._name, self.terminated = name, False

    def name(self):
        return self._name

    def username(self):
        return "PC1\\Numan"

    def terminate(self):
        self.terminated = True


@pytest.fixture
def _me(monkeypatch):
    monkeypatch.setattr(fixer.getpass, "getuser", lambda: "Numan")
    monkeypatch.setenv("USERDOMAIN", "PC1")


def test_kill_process_expected_name_mismatch_not_killed(monkeypatch, _me):
    p = _FakeProc("other.exe")
    monkeypatch.setattr(fixer.psutil, "Process", lambda pid: p)
    msg = fixer.kill_process(99999, "chrome.exe")
    assert not p.terminated
    assert msg == "PID 99999 artık chrome.exe değil (other.exe); yanlış süreç kapanmasın diye sonlandırılmadı"
    assert "sonlandırılmadı" in fixer.LOG_PATH.read_text(encoding="utf-8")


def test_kill_process_expected_name_match_case_insensitive(monkeypatch, _me):
    p = _FakeProc("Chrome.exe")
    monkeypatch.setattr(fixer.psutil, "Process", lambda pid: p)
    assert fixer.kill_process(99999, "chrome.EXE") == "Chrome.exe (PID 99999) sonlandırıldı"
    assert p.terminated


def test_kill_process_default_keeps_old_behaviour(monkeypatch, _me):
    p = _FakeProc("x.exe")
    monkeypatch.setattr(fixer.psutil, "Process", lambda pid: p)
    assert fixer.kill_process(99999) == "x.exe (PID 99999) sonlandırıldı"
    assert p.terminated
