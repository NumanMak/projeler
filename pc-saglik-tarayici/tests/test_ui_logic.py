import ui_logic as u


def test_human_size():
    assert u.human_size(0) == "0 B"
    assert u.human_size(1023) == "1023 B"
    assert u.human_size(1024) == "1.0 KB"
    assert u.human_size(1536) == "1.5 KB"
    assert u.human_size(5 * 2**20) == "5.0 MB"
    assert u.human_size(3 * 2**30 + 2**29) == "3.5 GB"


FILES = [{"path": "a", "size": 30, "mtime": 200.0},
         {"path": "b", "size": 10, "mtime": 300.0},
         {"path": "c", "size": 20, "mtime": 100.0}]


def test_sort_files():
    assert [f["path"] for f in u.sort_files(FILES, "size", False)] == ["b", "c", "a"]
    assert [f["path"] for f in u.sort_files(FILES, "size", True)] == ["a", "c", "b"]
    assert [f["path"] for f in u.sort_files(FILES, "mtime", False)] == ["c", "a", "b"]
    assert [f["path"] for f in u.sort_files(FILES, "mtime", True)] == ["b", "a", "c"]
    assert [f["path"] for f in FILES] == ["a", "b", "c"]  # girdi değişmez


def test_selected_total():
    assert u.selected_total(FILES, set()) == (0, 0)
    assert u.selected_total(FILES, {0, 2}) == (2, 50)


def test_level_icon():
    assert u.level_icon("kritik") == "🔴"
    assert u.level_icon("uyari") == "🟡"
    assert u.level_icon("iyi") == "🟢"
    assert u.level_icon("?") == "🟡"


def test_fix_description():
    assert u.fix_description(None) == ""
    assert u.fix_description("open_updates") == "Windows Update ayar sayfasını aç"
    assert u.fix_description("open_drivers") == "Aygıt Yöneticisi'ni aç"
    assert u.fix_description("temp").startswith("Geçici dosyaları listele")
    assert u.fix_description("bilinmeyen") == ""


def test_killable_procs():
    data = [("chrome.exe", 10), ("csrss.exe", 5), ["System", 4], ("x.exe", 0)]
    assert u.killable_procs(data, lambda n, p: n != "csrss.exe" and p not in (0, 4)) == [("chrome.exe", 10)]
    assert u.killable_procs(None, lambda n, p: True) == []


def test_format_date():
    assert u.format_date(0.0).count("-") == 2 and len(u.format_date(86400 * 400)) == 16
