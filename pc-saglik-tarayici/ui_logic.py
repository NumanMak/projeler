"""Arayüzsüz, test edilebilir yardımcılar."""
from datetime import datetime

_ICONS = {"kritik": "🔴", "uyari": "🟡", "iyi": "🟢"}
_FIX_TEXT = {
    "temp": "Geçici dosyaları listele; seçtiklerini Geri Dönüşüm Kutusu'na gönder",
    "kill": "Çok kaynak tüketen programları kapat",
    "startup": "Açılış programını devre dışı bırak",
    "sfc": "Sistem dosyalarını denetle (sfc /scannow, yönetici izni gerekir)",
    "open_updates": "Windows Update ayar sayfasını aç",
    "open_drivers": "Aygıt Yöneticisi'ni aç",
}


def human_size(n: int) -> str:
    if n < 1024:
        return f"{n} B"
    v = float(n)
    for unit in ("KB", "MB", "GB"):
        v /= 1024
        if v < 1024 or unit == "GB":
            return f"{v:.1f} {unit}"


def sort_files(files: list[dict], key: str, reverse: bool) -> list[dict]:
    return sorted(files, key=lambda f: f[key], reverse=reverse)


def selected_total(files: list[dict], selected: set[int]) -> tuple[int, int]:
    return len(selected), sum(files[i]["size"] for i in selected)


def level_icon(level: str) -> str:
    return _ICONS.get(level, "🟡")


def fix_description(fix: str | None) -> str:
    return _FIX_TEXT.get(fix, "")


def killable_procs(data, is_killable) -> list[tuple[str, int]]:
    return [(n, pid) for n, pid in (data or []) if is_killable(n, pid)]


def format_date(mtime: float) -> str:
    return datetime.fromtimestamp(mtime).strftime("%Y-%m-%d %H:%M")
