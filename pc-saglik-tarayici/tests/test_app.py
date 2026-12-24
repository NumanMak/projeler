"""Widget duman testleri: pencere hiç gösterilmez (withdraw), tüm eylemler ve diyaloglar sahte."""
import subprocess
import time
import tkinter as tk
from pathlib import Path
from tkinter import messagebox

import pytest

import app
import fixer
import scanner
from scanner import Finding


@pytest.fixture(autouse=True)
def _guard(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(fixer, "LOG_PATH", tmp_path / "log.txt")

    def boom(*a, **k):
        raise AssertionError("gerçek sistem çağrısı yapıldı")
    monkeypatch.setattr(subprocess, "run", boom)
    monkeypatch.setattr(subprocess, "Popen", boom)
    monkeypatch.setattr(fixer.os, "startfile", boom, raising=False)
    monkeypatch.setattr(fixer.winreg, "OpenKey", boom)
    for name in ("askyesno", "showinfo", "showerror"):  # ayrıca testler kendi cevabını verir
        monkeypatch.setattr(messagebox, name, boom)
    for name in ("run_sfc", "kill_process", "disable_startup", "open_settings", "delete_to_recycle"):
        monkeypatch.setattr(fixer, name, boom)
    # sahip denetimi psutil ister; burada yalnızca ad/PID kuralı (sahip testi test_fixer'da)
    monkeypatch.setattr(fixer, "killable", lambda n, pid: n.lower() not in fixer.PROTECTED and pid not in (0, 4))
    monkeypatch.setattr(fixer, "allowed_roots", lambda: [])
    monkeypatch.setattr(fixer, "list_temp_files", lambda roots, limit=5000: ([], 0))


@pytest.fixture(autouse=True)
def _no_windows(monkeypatch):
    """Hiçbir pencere görünmesin: Toplevel anında gizlenir, deiconify/mainloop etkisiz/yasak."""
    orig = tk.Toplevel.__init__

    def hidden_init(self, *a, **k):
        orig(self, *a, **k)
        self.withdraw()
    monkeypatch.setattr(tk.Toplevel, "__init__", hidden_init)
    monkeypatch.setattr(tk.Wm, "wm_deiconify", lambda self: None)
    monkeypatch.setattr(tk.Wm, "deiconify", lambda self: None)

    def no_loop(*a, **k):
        raise AssertionError("mainloop çağrıldı")
    monkeypatch.setattr(tk.Misc, "mainloop", no_loop)


@pytest.fixture
def root():
    try:
        r = tk.Tk()
    except tk.TclError:
        pytest.skip("Tk oluşturulamadı")
    r.withdraw()
    try:
        yield r
    finally:
        r.destroy()


def test_window_guard_toplevel_is_withdrawn(root):
    t = tk.Toplevel(root)
    t.deiconify()
    assert t.state() == "withdrawn" and root.state() == "withdrawn"
    t.destroy()


LOC = r"HKU\S-1-5-21-1-2-3\SOFTWARE\Microsoft\Windows\CurrentVersion\Run"


def pump(root, cond, timeout=5):
    end = time.time() + timeout
    while not cond() and time.time() < end:
        root.update()
        time.sleep(0.01)
    assert cond()


def dialogs(monkeypatch, yes=True):
    calls = {"ask": [], "info": [], "error": []}
    monkeypatch.setattr(messagebox, "askyesno", lambda t, m, **k: calls["ask"].append(m) or yes)
    monkeypatch.setattr(messagebox, "showinfo", lambda t, m, **k: calls["info"].append(m))
    monkeypatch.setattr(messagebox, "showerror", lambda t, m, **k: calls["error"].append(m))
    return calls


def test_scan_combines_and_disables_button(root, monkeypatch):
    monkeypatch.setattr(scanner, "scan_basic", lambda: [Finding("RAM", "iyi", "x")])
    monkeypatch.setattr(scanner, "scan_system", lambda: [Finding("Disk", "kritik", "a\nb", "open_updates")])
    a = app.App(root)
    a.start_scan()
    assert a.btn_scan.instate(["disabled"])
    pump(root, lambda: len(a.findings) == 2)
    assert not a.btn_scan.instate(["disabled"])
    rows = [a.tree.item(i, "values") for i in a.tree.get_children()]
    assert rows[0] == ("", "🟢", "RAM", "x", "")
    assert rows[1] == ("☐", "🔴", "Disk", "a · b", "Windows Update ayar sayfasını aç")


def test_scan_exception_becomes_finding(root, monkeypatch):
    def bad():
        raise RuntimeError("kötü")
    monkeypatch.setattr(scanner, "scan_basic", bad)
    monkeypatch.setattr(scanner, "scan_system", lambda: [])
    a = app.App(root)
    a.start_scan()
    pump(root, lambda: len(a.findings) == 1)
    assert a.findings[0].detail == "Tarama hatası: kötü"
    assert not a.btn_scan.instate(["disabled"])


def test_fix_no_answer_changes_nothing(root, monkeypatch):
    calls = dialogs(monkeypatch, yes=False)
    a = app.App(root)
    a.findings = [Finding("U", "uyari", "d", "open_updates"), Finding("S", "uyari", "d", "startup", [{"name": "x", "command": "c", "location": LOC}])]
    a.checked = {0, 1}
    a.fix_selected()  # fixer.* boom -> çağrılsaydı test patlardı
    assert len(calls["ask"]) == 2 and calls["info"] == [] and calls["error"] == []
    assert all(m.startswith("Bu işlem şunu yapacak:") and m.endswith("Onaylıyor musun?") for m in calls["ask"])


def test_fix_open_settings_and_error(root, monkeypatch):
    calls = dialogs(monkeypatch)
    opened = []
    monkeypatch.setattr(fixer, "open_settings", lambda k: opened.append(k))
    a = app.App(root)
    a.findings = [Finding("U", "uyari", "d", "open_drivers")]
    a.checked = {0}
    a.fix_selected()
    assert opened == ["open_drivers"] and len(calls["info"]) == 1

    def fail(k):
        raise OSError("yok")
    monkeypatch.setattr(fixer, "open_settings", fail)
    a.fix_selected()
    assert calls["error"] == ["Açılamadı: yok"]


def test_kill_offers_only_killable_and_confirms_each(root, monkeypatch):
    calls = dialogs(monkeypatch)
    killed = []
    monkeypatch.setattr(fixer, "kill_process", lambda pid, name=None: killed.append((pid, name)) or f"ok {pid}")
    a = app.App(root)
    a.findings = [Finding("RAM", "kritik", "d", "kill", [("chrome.exe", 10), ("csrss.exe", 5), ("System", 4)])]
    a.checked = {0}
    a.fix_selected()
    assert killed == [(10, "chrome.exe")] and len(calls["ask"]) == 1 and "chrome.exe (PID 10)" in calls["ask"][0]
    assert calls["info"] == ["ok 10"]


def test_startup_disable(root, monkeypatch):
    calls = dialogs(monkeypatch)
    done = []
    monkeypatch.setattr(fixer, "disable_startup", lambda n: done.append(n) or "kapandı")
    a = app.App(root)
    a.findings = [Finding("S", "uyari", "d", "startup", [{"name": "A", "command": "c", "location": LOC}])]
    a.checked = {0}
    a.fix_selected()
    assert done == ["A"] and calls["info"] == ["kapandı"]


def test_sfc_confirm_no_and_yes(root, monkeypatch):
    calls = dialogs(monkeypatch, yes=False)
    a = app.App(root)
    a.deep_scan()
    assert len(calls["ask"]) == 1 and "yönetici" in calls["ask"][0].lower() and "uzun" in calls["ask"][0]
    assert not a.btn_sfc.instate(["disabled"])
    calls = dialogs(monkeypatch, yes=True)
    monkeypatch.setattr(fixer, "run_sfc", lambda: "sfc bitti")
    a.deep_scan()
    pump(root, lambda: calls["info"])
    assert calls["info"] == ["sfc bitti"] and not a.btn_sfc.instate(["disabled"])


def make_files(n=3):
    return [{"path": Path(rf"C:\T\f{i}.tmp"), "size": 1024 * (i + 1), "mtime": 1000.0 * (i + 1)} for i in range(n)]


def test_picker_default_empty_select_sort_delete(root, monkeypatch):
    calls = dialogs(monkeypatch)
    files = make_files()
    monkeypatch.setattr(fixer, "list_temp_files", lambda roots, limit=5000: (files, 7))
    p = app.TempPicker(root, app.Runner(root))
    pump(root, lambda: p.files)
    assert p.selected == set()
    assert p.total.cget("text") == "Seçili: 0 dosya, 0 B"
    assert "ve 7 dosya daha (listede gösterilmiyor)" in p.info.cget("text")
    p.set_all(True)
    assert p.total.cget("text") == "Seçili: 3 dosya, 6.0 KB"
    p.set_all(False)
    p.sort("size")
    assert p.tree.get_children() == ("0", "1", "2")
    p.sort("size")
    assert p.tree.get_children() == ("2", "1", "0")
    p.toggle(1)
    assert p.total.cget("text") == "Seçili: 1 dosya, 2.0 KB"

    assert p.state() == "withdrawn"
    rec = []
    monkeypatch.setattr(fixer, "delete_to_recycle", lambda paths, roots: rec.append((paths, roots)) or {"deleted": paths, "skipped": [(Path("x"), "neden")]})
    p.runner = app.Runner(root)

    # Hayır -> silme çağrılmaz, işçi başlamaz, düğme durumu aynı
    calls = dialogs(monkeypatch, yes=False)
    p.delete()
    assert len(calls["ask"]) == 1 and rec == [] and p.runner.q.empty()
    assert not p.btn_del.instate(["disabled"]) and p.selected == {1}
    time.sleep(0.2)
    root.update()
    assert rec == []

    # Evet -> tam bir çağrı, yalnızca seçili gerçek yol ve izinli kökler
    calls = dialogs(monkeypatch, yes=True)
    seen = []  # onay anında silme henüz çağrılmamış olmalı
    monkeypatch.setattr(messagebox, "askyesno", lambda t, m, **k: calls["ask"].append(m) or seen.append(len(rec)) or True)
    p.delete()
    text = calls["ask"][0]
    assert len(calls["ask"]) == 1 and seen == [0]
    assert "1 dosya (2.0 KB)" in text and "Geri Dönüşüm Kutusu" in text and "kalıcı silmeden önce" in text
    pump(root, lambda: calls["info"])
    assert rec == [([files[1]["path"]], p.roots)]
    assert calls["info"][0].startswith("Silinen: 1\nAtlanan: 1") and "x: neden" in calls["info"][0]
    assert [f["path"] for f in p.files] == [files[0]["path"], files[2]["path"]]
    p.destroy()


def recorder(monkeypatch, name, ret="ok"):
    rec = []
    monkeypatch.setattr(fixer, name, lambda *a, **k: rec.append(a) or ret)
    return rec


def test_temp_confirm_no_then_yes(root, monkeypatch):
    opened = []
    monkeypatch.setattr(app, "TempPicker", lambda r, runner: opened.append(r))
    a = app.App(root)
    a.findings = [Finding("T", "uyari", "d", "temp")]
    a.checked = {0}
    calls = dialogs(monkeypatch, yes=False)
    a.fix_selected()
    assert len(calls["ask"]) == 1 and "geçici dosya listesini açacak" in calls["ask"][0] and opened == []
    calls = dialogs(monkeypatch, yes=True)
    a.fix_selected()
    assert len(calls["ask"]) == 1 and opened == [root]


def test_picker_opens_withdrawn(root, monkeypatch):
    p = app.TempPicker(root, app.Runner(root))
    assert p.state() == "withdrawn"
    p.destroy()


def test_kill_no_then_yes_exact_args(root, monkeypatch):
    rec = recorder(monkeypatch, "kill_process", "kapandı")
    a = app.App(root)
    a.findings = [Finding("RAM", "kritik", "d", "kill", [("chrome.exe", 10)])]
    a.checked = {0}
    calls = dialogs(monkeypatch, yes=False)
    a.fix_selected()
    assert rec == [] and len(calls["ask"]) == 1 and "chrome.exe (PID 10)" in calls["ask"][0]
    calls = dialogs(monkeypatch, yes=True)
    a.fix_selected()
    assert rec == [(10, "chrome.exe")]  # onaylanan ad da geçirilir
    assert len(calls["ask"]) == 1


def test_startup_and_open_confirm_text(root, monkeypatch):
    dis = recorder(monkeypatch, "disable_startup", "m")
    opn = recorder(monkeypatch, "open_settings", None)
    a = app.App(root)
    a.findings = [Finding("S", "uyari", "d", "startup", [{"name": "Foo", "command": "c", "location": LOC}]),
                  Finding("U", "uyari", "d", "open_updates")]
    a.checked = {0, 1}
    calls = dialogs(monkeypatch, yes=False)
    a.fix_selected()
    assert dis == [] and opn == [] and len(calls["ask"]) == 2
    calls = dialogs(monkeypatch, yes=True)
    a.fix_selected()
    assert len(calls["ask"]) == 2 and "Foo açılış programını" in calls["ask"][0]
    assert "Windows Update ayar sayfasını aç" in calls["ask"][1]
    assert dis == [("Foo",)] and opn == [("open_updates",)]


def test_startup_only_user_run_reaches_disable(root, monkeypatch):
    dis = recorder(monkeypatch, "disable_startup", "m")
    a = app.App(root)
    a.findings = [Finding("S", "uyari", "d", "startup", [
        {"name": "Foo", "command": "c", "location": r"HKLM\Software\Run"},
        {"name": "Bar", "command": "c", "location": LOC}])]
    a.checked = {0}
    calls = dialogs(monkeypatch, yes=True)
    a.fix_selected()
    assert dis == [("Bar",)] and len(calls["ask"]) == 1


def test_fix_button_disabled_during_scan_and_sfc(root, monkeypatch):
    monkeypatch.setattr(scanner, "scan_basic", lambda: [])
    monkeypatch.setattr(scanner, "scan_system", lambda: [])
    a = app.App(root)
    a.start_scan()
    assert a.btn_fix.instate(["disabled"])
    pump(root, lambda: not a.btn_scan.instate(["disabled"]))
    assert not a.btn_fix.instate(["disabled"])
    calls = dialogs(monkeypatch, yes=True)

    def bad():
        raise RuntimeError("x")
    monkeypatch.setattr(fixer, "run_sfc", bad)  # hata yolu
    a.deep_scan()
    assert a.btn_fix.instate(["disabled"])
    pump(root, lambda: calls["error"])
    assert not a.btn_fix.instate(["disabled"]) and not a.btn_sfc.instate(["disabled"])


def test_scan_error_path_reenables_fix_button(root, monkeypatch):
    a = app.App(root)
    calls = dialogs(monkeypatch)
    a.btn_fix.state(["disabled"])
    a._scanned(None, RuntimeError("e"))
    assert not a.btn_fix.instate(["disabled"]) and calls["error"]


def test_env_problem_messages():
    ok = (3, 12, 0)
    assert app.env_problem(ok, None) is None
    assert app.env_problem((3, 11, 9), None).startswith("Python 3.12 veya üstü gerekli (şu an 3.11)")
    m = app.env_problem(ok, ImportError("No module named psutil"))
    assert "pip install -r requirements.txt" in m and "psutil" in m


def _no_tk(*a, **k):
    raise AssertionError("pencere açıldı")


def test_main_refuses_when_admin(monkeypatch):
    shown = []
    monkeypatch.setattr(app, "is_admin", lambda: True)
    monkeypatch.setattr(app, "show_fatal", shown.append)
    monkeypatch.setattr(app.tk, "Tk", _no_tk)
    app.main()
    assert shown == [app.ADMIN_MSG] and "normal şekilde başlat" in app.ADMIN_MSG


def test_main_reports_env_problem(monkeypatch):
    shown = []
    monkeypatch.setattr(app, "_IMPORT_ERROR", ImportError("psutil"))
    monkeypatch.setattr(app, "show_fatal", shown.append)
    monkeypatch.setattr(app.tk, "Tk", _no_tk)
    app.main()
    assert len(shown) == 1 and "pip install" in shown[0]


def test_is_admin_values(monkeypatch):
    import ctypes

    class W:  # sahte windll
        class shell32:
            IsUserAnAdmin = staticmethod(lambda: 1)
    monkeypatch.setattr(ctypes, "windll", W, raising=False)
    assert app.is_admin() is True

    def boom():
        raise OSError()
    W.shell32.IsUserAnAdmin = staticmethod(boom)
    assert app.is_admin() is False
