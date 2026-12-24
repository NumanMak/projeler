# PC Sağlık Tarayıcı

Bilgisayarını tarar (RAM, işlemci, disk, güncelleme, sürücü, antivirüs, güvenlik duvarı, açılış programları, geçici dosyalar) ve sorunları **yalnızca senin onayınla** düzeltir.

## Kurulum
1. Python 3.12 veya üstünü yükle (python.org).
2. Komut satırında proje klasöründe: `pip install -r requirements.txt` (yalnızca `psutil`; `pytest` sadece test için gerekir).

## Başlatma
`python app.py`

**Yönetici olarak çalıştırma.** Uygulama yönetici olarak açılırsa kendini kapatır. Yönetici izni gereken işlem (ör. `sfc`) için izni yalnızca o işlem sırasında kendisi ister.

## Ne yapar, ne yapmaz
- Tarama yalnızca okur; hiçbir şeyi değiştirmez.
- Her düzeltme için ayrı bir onay penceresi çıkar; "Hayır" dersen hiçbir şey değişmez.
- Geçici dosyalar: listeden kendin seçersin (varsayılan hiçbiri seçili değil), yalnızca bilinen geçici klasörlerdeki dosyalar silinebilir.
- Program kapatma: yalnızca kendi kullanıcına ait, sistem süreci olmayanlar sunulur.
- Açılış programı: yalnızca kullanıcı kayıt defteri (HKCU Run) kaydı devre dışı bırakılabilir; diğerleri listelenir ama değiştirilmez.
- Güncelleme ve sürücü sorunlarında yalnızca ilgili Windows sayfası açılır, kurulum yapılmaz.

## Silme ve Geri Dönüşüm Kutusu
Dosyalar önce Geri Dönüşüm Kutusu'na gönderilir. Windows, kutu kullanılamıyorsa kalıcı silmeden önce kendi penceresiyle sorabilir; bu pencereler Windows'a aittir.

## Kayıt dosyası
Her işlem uygulama klasöründeki `log.txt` dosyasına yazılır (zaman, işlem, sonuç).

## Testler
`python -m pytest` (gerçek silme, kayıt defteri veya pencere açmaz).
