# Gece Misafirleri

Tarayıcıda çalışan 3D korku oyunu. Eski bir apartman dairesinde beş gece boyunca kapını çalanların insan olup olmadığına sen karar verirsin.

## Çalıştırma

`OYUNU-AC.bat` dosyasına çift tıkla. Node.js gerekir, kurulum ya da derleme yoktur. Adres: http://localhost:8124

## Tuşlar

W A S D yürü, fare bak, E kullan, F fener, Shift hızlı, Esc duraklat.

## Kurallar

- Her gece iki ziyaretçi gelir. Dürbünden bak, istersen kapıyı aç; soru sor, gözüne, eline, dişine ve eşyasına bak.
- İnsanı içeri alırsan erzak ve su getirir. İnsan olmayanı alırsan bir can gider.
- Gündüz mutfak dolabını ara, ecza dolabında yaranı sar, kanepede uyu.

## Dosyalar

| Dosya | İş |
|---|---|
| `src/veri.js` | Ziyaretçiler ve sonlar |
| `src/sim.js` | Oyun kuralları |
| `src/dunya.js` | 3D daire, ışık, kamera, görüntü efektleri |
| `src/main.js` | Akış, arayüz, tuşlar |
| `src/ses.js` | Bütün sesler (kodla üretilir) |
| `arac/kadro-kes.mjs` | Yeşil fonlu kadro görsellerini kişilere ayırır |

Test: `npm test`. Kişi ve doku görselleri yapay zekâyla üretildi. `vendor` içindeki three.js MIT lisanslıdır.

## Sırada

Ekin, Suna, Arda, Sessiz Kadın, Mert ve Aynadaki şimdilik "İnsan mısın lan sen?" kadrosundaki yüzleri kullanıyor. Yeni kadro görselleri gelince `arac/kadro-kes.mjs` içindeki listeyi güncelleyip çalıştırmak yeterli.
