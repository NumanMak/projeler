"""PC Sağlık Tarayıcı arayüzü. Hiçbir düzeltme kullanıcı onayı olmadan yapılmaz."""
from __future__ import annotations

import queue
import sys
import threading
import tkinter as tk
from tkinter import messagebox, ttk

try:  # psutil yoksa ham traceback yerine anlaşılır mesaj (main() gösterir)
    import fixer
    import scanner
    _IMPORT_ERROR = None
except Exception as _e:
    fixer = scanner = None
    _IMPORT_ERROR = _e
from ui_logic import (fix_description, format_date, human_size, killable_procs, level_icon,
                      selected_total)

CHECK, UNCHECK = "☑", "☐"


ADMIN_MSG = ("Bu uygulama yönetici olarak çalıştırılmamalı.\n\n"
             "Lütfen normal şekilde başlat (\"Yönetici olarak çalıştır\" kullanma). Uygulama, "
             "yönetici izni gerektiren işlemler (ör. sfc) için izni yalnızca o işlem sırasında kendisi ister.")


def is_admin() -> bool:
    try:
        import ctypes
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:  # Windows değil / çağrı başarısız: yönetici sayma
        return False


def env_problem(version, import_error) -> str | None:
    if tuple(version[:2]) < (3, 12):
        return f"Python 3.12 veya üstü gerekli (şu an {version[0]}.{version[1]}). python.org'dan yükle."
    if import_error is not None:
        return (f"Gerekli paket yüklenemedi ({import_error}).\n"
                "Komut satırında şunu çalıştır: pip install -r requirements.txt")
    return None


def show_fatal(msg: str) -> None:
    try:
        r = tk.Tk()
        r.withdraw()
        try:
            messagebox.showerror("PC Sağlık Tarayıcı", msg)
        finally:
            r.destroy()
    except Exception:  # Tk bile yoksa
        print(msg)


def ask(what: str) -> bool:
    return messagebox.askyesno("Onay", f"Bu işlem şunu yapacak: {what}\n\nOnaylıyor musun?")


class Runner:
    """Arka plan işi: iş parçacığı yalnızca kuyruğa yazar; widget'a ana iş parçacığı dokunur."""

    def __init__(self, root: tk.Misc):
        self.root, self.q = root, queue.Queue()
        self._poll()

    def run(self, fn, done) -> None:
        def work():
            try:
                res = (fn(), None)
            except Exception as e:  # iş parçacığı sessizce ölmesin
                res = (None, e)
            self.q.put((done, res))
        threading.Thread(target=work, daemon=True).start()

    def _poll(self) -> None:
        try:
            while True:
                done, (val, err) = self.q.get_nowait()
                try:
                    done(val, err)
                except Exception as e:
                    messagebox.showerror("Hata", str(e))
        except queue.Empty:
            pass
        try:
            self.root.after(100, self._poll)
        except tk.TclError:  # pencere kapandı
            pass


def full_scan() -> list[scanner.Finding]:
    out = []
    for fn in (scanner.scan_basic, scanner.scan_system):
        try:
            out += fn()
        except Exception as e:
            out.append(scanner.Finding("Tarama", "uyari", f"Tarama hatası: {e}"))
    return out


class TempPicker(tk.Toplevel):
    def __init__(self, parent, runner: Runner):
        super().__init__(parent)
        self.title("Geçici dosyalar")
        self.geometry("900x480")
        self.runner, self.files, self.hidden = runner, [], 0
        self.selected: set[int] = set()  # varsayılan: boş
        self.sort_key, self.reverse = None, False
        self.roots = fixer.allowed_roots()

        self.info = ttk.Label(self, text="Yükleniyor…")
        self.info.pack(anchor="w", padx=8, pady=4)
        cols = ("sel", "ad", "klasor", "boyut", "tarih")
        self.tree = ttk.Treeview(self, columns=cols, show="headings", selectmode="none")
        for c, text, w in (("sel", "☐", 40), ("ad", "Ad", 220), ("klasor", "Klasör", 330),
                           ("boyut", "Boyut ▲▼", 90), ("tarih", "Tarih ▲▼", 130)):
            self.tree.heading(c, text=text)
            self.tree.column(c, width=w, anchor="w")
        self.tree.heading("boyut", command=lambda: self.sort("size"))
        self.tree.heading("tarih", command=lambda: self.sort("mtime"))
        self.tree.bind("<Button-1>", self._click)
        self.tree.pack(fill="both", expand=True, padx=8)
        bar = ttk.Frame(self)
        bar.pack(fill="x", padx=8, pady=6)
        self.total = ttk.Label(bar, text="")
        self.total.pack(side="left")
        self.btn_del = ttk.Button(bar, text="Seçilenleri Sil", command=self.delete)
        self.btn_del.pack(side="right")
        ttk.Button(bar, text="Hiçbirini seçme", command=lambda: self.set_all(False)).pack(side="right", padx=4)
        ttk.Button(bar, text="Tümünü seç", command=lambda: self.set_all(True)).pack(side="right")
        self.runner.run(lambda: fixer.list_temp_files(self.roots), self._loaded)

    def _loaded(self, res, err) -> None:
        if err:
            self.info.config(text=f"Liste alınamadı: {err}")
            return
        self.files, self.hidden = res
        self.render()

    def render(self) -> None:
        self.tree.delete(*self.tree.get_children())
        order = range(len(self.files))
        if self.sort_key:
            order = sorted(order, key=lambda i: self.files[i][self.sort_key], reverse=self.reverse)
        for i in order:
            f = self.files[i]
            self.tree.insert("", "end", iid=str(i), values=(
                CHECK if i in self.selected else UNCHECK, f["path"].name, str(f["path"].parent),
                human_size(f["size"]), format_date(f["mtime"])))
        text = f"{len(self.files)} dosya listelendi"
        if self.hidden:
            text += f" — ve {self.hidden} dosya daha (listede gösterilmiyor)"
        self.info.config(text=text)
        self.update_total()

    def update_total(self) -> None:
        n, size = selected_total(self.files, self.selected)
        self.total.config(text=f"Seçili: {n} dosya, {human_size(size)}")

    def sort(self, key: str) -> None:
        self.reverse = not self.reverse if self.sort_key == key else False
        self.sort_key = key
        self.render()

    def _click(self, event) -> None:
        row = self.tree.identify_row(event.y)
        if row and self.tree.identify_column(event.x) == "#1":
            self.toggle(int(row))

    def toggle(self, i: int) -> None:
        self.selected ^= {i}
        self.tree.set(str(i), "sel", CHECK if i in self.selected else UNCHECK)
        self.update_total()

    def set_all(self, on: bool) -> None:
        self.selected = set(range(len(self.files))) if on else set()
        self.render()

    def delete(self) -> None:
        n, size = selected_total(self.files, self.selected)
        if not n:
            messagebox.showinfo("Bilgi", "Hiç dosya seçilmedi.")
            return
        if not messagebox.askyesno("Son onay", (
                f"{n} dosya ({human_size(size)}) silinecek.\n"
                "Dosyalar Geri Dönüşüm Kutusu'na gönderilir; Windows kalıcı silmeden önce "
                "sana sorabilir.\n\nOnaylıyor musun?")):
            return
        paths = [self.files[i]["path"] for i in sorted(self.selected)]
        self.btn_del.state(["disabled"])
        self.runner.run(lambda: fixer.delete_to_recycle(paths, self.roots), self._deleted)

    def _deleted(self, res, err) -> None:
        self.btn_del.state(["!disabled"])
        if err:
            messagebox.showerror("Hata", f"Silme başarısız: {err}")
            return
        gone = set(res["deleted"])
        self.files = [f for f in self.files if f["path"] not in gone]
        self.selected = set()
        self.render()
        msg = f"Silinen: {len(res['deleted'])}\nAtlanan: {len(res['skipped'])}"
        if res["skipped"]:
            msg += "\n\n" + "\n".join(f"{p.name}: {why}" for p, why in res["skipped"][:15])
            if len(res["skipped"]) > 15:
                msg += f"\n… ve {len(res['skipped']) - 15} tane daha"
        messagebox.showinfo("Sonuç", msg)


class App:
    def __init__(self, root: tk.Tk):
        self.root, self.runner = root, Runner(root)
        self.findings: list[scanner.Finding] = []
        self.checked: set[int] = set()
        root.title("PC Sağlık Tarayıcı")
        root.geometry("1000x560")
        top = ttk.Frame(root)
        top.pack(fill="x", padx=8, pady=6)
        self.btn_scan = ttk.Button(top, text="Taramayı Başlat", command=self.start_scan)
        self.btn_scan.pack(side="left")
        self.btn_sfc = ttk.Button(top, text="Derin Tarama (sfc)", command=self.deep_scan)
        self.btn_sfc.pack(side="left", padx=6)
        self.status = ttk.Label(top, text="Hazır")
        self.status.pack(side="left", padx=10)
        self.bar = ttk.Progressbar(root, mode="indeterminate")
        self.bar.pack(fill="x", padx=8)
        cols = ("sel", "sev", "title", "detail", "fix")
        self.tree = ttk.Treeview(root, columns=cols, show="headings", selectmode="none")
        for c, text, w in (("sel", "☐", 40), ("sev", "Önem", 50), ("title", "Başlık", 150),
                           ("detail", "Ayrıntı", 450), ("fix", "Önerilen düzeltme", 280)):
            self.tree.heading(c, text=text)
            self.tree.column(c, width=w, anchor="w")
        self.tree.bind("<Button-1>", self._click)
        self.tree.pack(fill="both", expand=True, padx=8, pady=6)
        self.btn_fix = ttk.Button(root, text="Seçilenleri Düzelt", command=self.fix_selected)
        self.btn_fix.pack(anchor="e", padx=8, pady=6)

    # --- tarama ---
    def start_scan(self) -> None:
        self.btn_scan.state(["disabled"])
        self.btn_fix.state(["disabled"])
        self.status.config(text="Taranıyor…")
        self.bar.start(15)
        self.runner.run(full_scan, self._scanned)

    def _scanned(self, res, err) -> None:
        self.bar.stop()
        self.btn_scan.state(["!disabled"])
        self.btn_fix.state(["!disabled"])
        if err:
            self.status.config(text="Tarama başarısız")
            messagebox.showerror("Hata", f"Tarama başarısız: {err}")
            return
        self.findings, self.checked = res, set()
        self.status.config(text=f"{len(res)} bulgu")
        self.render()

    def render(self) -> None:
        self.tree.delete(*self.tree.get_children())
        for i, f in enumerate(self.findings):
            self.tree.insert("", "end", iid=str(i), values=(
                (CHECK if i in self.checked else UNCHECK) if f.fix else "", level_icon(f.level),
                f.title, f.detail.replace("\n", " · "), fix_description(f.fix)))

    def _click(self, event) -> None:
        row = self.tree.identify_row(event.y)
        if row and self.tree.identify_column(event.x) == "#1" and self.findings[int(row)].fix:
            self.checked ^= {int(row)}
            self.tree.set(row, "sel", CHECK if int(row) in self.checked else UNCHECK)

    # --- sfc ---
    def deep_scan(self) -> None:
        if not messagebox.askyesno("Onay", (
                "Bu işlem şunu yapacak: sfc /scannow ile sistem dosyalarını denetleyecek.\n"
                "Yönetici izni (UAC) ister ve uzun sürebilir (birkaç dakikadan uzun).\n\n"
                "Onaylıyor musun?")):
            return
        self.btn_sfc.state(["disabled"])
        self.btn_fix.state(["disabled"])
        self.status.config(text="sfc çalışıyor…")
        self.bar.start(15)
        self.runner.run(fixer.run_sfc, self._sfc_done)

    def _sfc_done(self, res, err) -> None:
        self.bar.stop()
        self.btn_sfc.state(["!disabled"])
        self.btn_fix.state(["!disabled"])
        self.status.config(text="Hazır")
        if err:
            messagebox.showerror("Hata", f"sfc çalıştırılamadı: {err}")
        else:
            messagebox.showinfo("sfc sonucu", res)

    # --- düzeltmeler: her biri ayrı onay ister ---
    def fix_selected(self) -> None:
        if not self.checked:
            messagebox.showinfo("Bilgi", "Düzeltmek için önce listeden bulgu seç.")
            return
        for i in sorted(self.checked):
            f = self.findings[i]
            {"temp": self._fix_temp, "kill": self._fix_kill, "startup": self._fix_startup,
             "sfc": lambda _f: self.deep_scan()}.get(f.fix, self._fix_open)(f)

    def _fix_temp(self, f) -> None:
        if ask("geçici dosya listesini açacak; hiçbir şey silmeden önce dosyaları sen seçip ayrıca onaylayacaksın"):
            TempPicker(self.root, self.runner)

    def _fix_kill(self, f) -> None:
        procs = killable_procs(f.data, fixer.killable)
        if not procs:
            messagebox.showinfo("Bilgi", "Kapatılabilecek güvenli bir süreç yok.")
            return
        msgs = []
        for name, pid in procs:
            if not ask(f"{name} (PID {pid}) programını kapatacak; kaydedilmemiş çalışma kaybolabilir"):
                continue
            try:
                msgs.append(fixer.kill_process(pid, name))
            except Exception as e:
                msgs.append(f"{name} (PID {pid}) kapatılamadı: {e}")
        if msgs:
            messagebox.showinfo("Sonuç", "\n".join(msgs))

    def _fix_startup(self, f) -> None:
        msgs = []
        for item in f.data or []:
            if not scanner.is_user_run(item.get("location")):
                continue  # yalnızca HKCU Run değiştirilebilir
            name = item.get("name")
            if not name or not ask(f"{name} açılış programını devre dışı bırakacak "
                                   f"({item.get('location') or '?'})"):
                continue
            try:
                msgs.append(fixer.disable_startup(name))
            except Exception as e:
                msgs.append(f"{name} devre dışı bırakılamadı: {e}")
        if msgs:
            messagebox.showinfo("Sonuç", "\n".join(msgs))

    def _fix_open(self, f) -> None:
        if not ask(fix_description(f.fix)):
            return
        try:
            fixer.open_settings(f.fix)
            messagebox.showinfo("Sonuç", "Sayfa açıldı; kurulumu sen yapacaksın.")
        except Exception as e:
            messagebox.showerror("Hata", f"Açılamadı: {e}")


def main() -> None:
    problem = env_problem(sys.version_info, _IMPORT_ERROR)
    if problem is None and is_admin():
        problem = ADMIN_MSG
    if problem:
        show_fatal(problem)
        return
    root = tk.Tk()
    App(root)
    root.mainloop()


if __name__ == "__main__":
    main()
