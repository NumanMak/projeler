# İnsan mısın lan sen?

Tarayıcıda çalışan 3D korku oyunu. Yağmurlu bir köy evinde yedi gece kapını çalanların insan olup olmadığına sen karar verirsin.

Tarayıcıda oyna: https://numanmak.github.io/projeler/insan-misin-lan-sen/ (bilgisayar ve telefon)

## Bilgisayarda çalıştırma

`baslat.bat` dosyasına çift tıkla. Node.js gerekir, kurulum ya da derleme yoktur. Adres: http://localhost:8123

## Tuşlar

W A S D yürü, fare bak, E etkileşim, F fener, Shift hızlı, Esc duraklat. Gece sahnelerini Boşluk ya da tıklama geçer.

Telefon ve tablette dokunmatik kontroller kendiliğinden açılır: sol yarıda sürükleyerek yürü, sağ yarıda kaydırarak bak, çıkan düğmelere dokun.

Kapı açılırken üç korkutmadan biri rastgele çıkar (karanlıktan atılma, boş eşik, savrulan kapı), bazen hiçbiri çıkmaz. Seçim kişinin yaratık olup olmadığına bakmaz, ipucu vermez. Gece arada bir gelen fısıltı, inilti ve tırnak sesleri de öyledir.

## Kurallar

- İnsan olmayanların her zaman en az iki belirtisi vardır. İnsanlarda en fazla bir tuhaflık olur.
- Belirtiler: diş, göz, el, ateş, nabız, nefes buharı, kimlik, çelişkili hikâye.
- Oyun sonucu söylemez. Görüntüye bakıp kararı sen verirsin.
- Ev boş kalırsa pencereler zorlanır. Yanlış kişiyi alırsan geceleri birini öldürür.
- Tuz: yaratığı yakıp kaçırır, insana bir şey yapmaz. Sayılıdır (kolay 4, normal 3, zor 2 avuç).
- Maşa: yaratığı küle çevirir, bir daha dönmez. İnsana vurursan o gece gereken savunma bir artar.
- Oyun her sabah kaydedilir. Altı farklı son vardır.

## Dosyalar

| Dosya | İş |
|---|---|
| `src/veri.js` | Kişiler, konuşmalar, belirtiler, sonlar |
| `src/sim.js` | Oyun kuralları ve denge |
| `src/dunya.js` | 3D ev, ışık, kamera, görüntü efektleri |
| `src/hareket.js` | Kişi animasyonları, yanma efekti, parçacıklar |
| `src/main.js` | Akış, arayüz, tuşlar, gece sahneleri |
| `src/ses.js` | Bütün sesler (kodla üretilir) |
| `gorsel/` | Dokular ve kişi görselleri |

Test: `npm test`.

Karakter görselleri yapay zekâyla üretildi. `vendor/` içindeki three.js MIT lisanslıdır.
