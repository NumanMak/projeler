// Oyun kuralları. Ekran, ses ve 3D bilmez; test edilebilir.
import { KADRO } from './veri.js';

export const GECE = 5;
export const ZIYARET = 2;
export const kisi = (id) => KADRO.find((k) => k.id === id);

export const yeniOyun = () => ({ gun: 1, faz: 'gece', erzak: 5, su: 5, ilac: 2, can: 3, gelen: 0, gorulen: [], evde: [], arandi: false, kaybedilen: 0, durdurulan: 0, sizan: 0, son: null });

export function siradaki(s, rnd = Math.random) {
  if (s.gelen >= ZIYARET) return null;
  const kalan = KADRO.filter((k) => !s.gorulen.includes(k.id));
  const k = s.gorulen.length === 0 ? KADRO[0] : kalan[Math.floor(rnd() * kalan.length)];
  s.gorulen.push(k.id);
  return k;
}

// karar: 'al' | 'kov' | 'vur'
export function karar(s, id, ne) {
  const k = kisi(id); s.gelen++;
  let baslik; let metin;
  if (ne === 'al') {
    if (k.insan) { s.erzak++; s.su++; s.evde.push(id); baslik = 'Kapı açıldı'; metin = `${k.ad} içeri girdi. Yanında biraz yiyecek ve su vardı.`; }
    else { s.can--; s.sizan++; baslik = 'Bir şey yanlış'; metin = `${k.ad} eşikten geçti. Kapıyı kapatmaya çalıştın ama çok geç kaldın.`; }
  } else if (ne === 'kov') {
    if (k.insan) s.kaybedilen++;
    baslik = 'Kapı kapandı'; metin = k.insan ? `${k.ad} karanlıkta uzaklaştı. Belki de yardım bekleyen gerçek bir insandı.` : 'Tıklamalar koridorun ucuna doğru uzaklaştı.';
  } else if (k.insan) { s.can--; s.kaybedilen++; baslik = 'Yanlış karar'; metin = 'Tetiği çektin. O yabancı insandı. Silahın sesi boş merdivenlerde yankılandı.'; }
  else { s.durdurulan++; s.erzak++; baslik = 'Tehdit durduruldu'; metin = 'Karaltı yere yığıldı. Üzerinde bulduğun erzakı aldın.'; }
  if (s.can <= 0) s.son = 'yalnizlik';
  return { baslik, metin };
}

export function sabah(s) { s.faz = 'gun'; s.arandi = false; }
export function ara(s, rnd = Math.random) {
  if (s.arandi) return null;
  s.arandi = true;
  const [alan, ad] = [['erzak', 'bir konserve'], ['su', 'bir şişe su'], ['ilac', 'bir kutu ilaç']][Math.floor(rnd() * 3)];
  s[alan]++; return ad;
}
export function sar(s) { if (s.ilac < 1 || s.can >= 3) return false; s.ilac--; s.can++; return true; }

export function gunuBitir(s) {
  s.erzak = Math.max(0, s.erzak - 1); s.su = Math.max(0, s.su - 1);
  if (!s.erzak || !s.su) s.can--;
  if (s.can <= 0) s.son = 'aclik';
  else if (s.gun >= GECE) s.son = s.sizan >= 2 ? 'icerdekiler' : s.kaybedilen >= 3 ? 'yalniz' : 'safak';
  else { s.gun++; s.gelen = 0; s.faz = 'gece'; }
  return s.son;
}
