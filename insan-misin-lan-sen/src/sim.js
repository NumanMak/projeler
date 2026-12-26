// Oyun kuralları. DOM ve 3D bilmez; durum düz JSON'dur, kayıt buna dayanır.
import { rng } from './rng.js';
import { KADRO, BELIRTI, YIL } from './veri.js';

export const KAPASITE = 5;
export const SON_GUN = 7;
export const GEREKEN = [0, 1, 1, 2, 2, 3, 3]; // o gece savunma için gereken kişi
const YENI = [2, 2, 2, 2, 2, 1, 1]; // toplam 12: kadronun tamamı
export const TEST = ['dis', 'goz', 'el', 'isi', 'kalp', 'kimlik'];
const GORSEL = ['dis', 'goz', 'el']; // yakın plan görseli gerektirenler
const YUMUSAK = ['isi', 'kalp', 'hikaye']; // insanda da tesadüfen çıkabilenler
export const ZORLUK = {
  kolay: { ad: 'Kolay', enerji: 4, gunduz: 4, oran: 0.38, belirti: [4, 5], sasirt: 0.2, haber: 1, tuz: 4 },
  normal: { ad: 'Normal', enerji: 2.5, gunduz: 3, oran: 0.45, belirti: [3, 4], sasirt: 0.35, haber: 0.8, tuz: 3 },
  zor: { ad: 'Zor', enerji: 2, gunduz: 2, oran: 0.5, belirti: [2, 3], sasirt: 0.55, haber: 0.6, tuz: 2 },
};

const karistir = (r, a) => {
  const d = [...a];
  for (let i = d.length - 1; i > 0; i--) { const j = r.int(0, i); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
};

// Bir kişinin o geceki halini üretir. Yaratıkta en az iki belirti, insanda en çok bir tane olur.
export function kisiUret(r, id, yaratik, { zorluk = 'normal', gunun = null, donus = false, yakin = true } = {}) {
  const z = ZORLUK[zorluk];
  const k = KADRO[id];
  let b = [];
  const olasi = Object.keys(BELIRTI).filter((x) => yakin || !GORSEL.includes(x));
  if (yaratik) {
    const n = r.int(...z.belirti);
    if (olasi.includes(gunun) && r.chance(0.85)) b.push(gunun);
    for (const x of karistir(r, olasi)) if (b.length < n && !b.includes(x)) b.push(x);
  } else if (r.chance(z.sasirt)) b = [r.pick(YUMUSAK)];
  const has = (x) => b.includes(x);

  const kimlik = { foto: id, dogum: YIL - k.yas, memleket: k.memleket };
  if (has('kimlik')) {
    const tur = r.pick(['foto', 'dogum', 'memleket']);
    const digerleri = Object.keys(KADRO).filter((x) => x !== id);
    if (tur === 'foto') kimlik.foto = r.pick(digerleri.filter((x) => KADRO[x].cins === k.cins));
    if (tur === 'dogum') kimlik.dogum += r.pick([-1, 1]) * r.int(9, 16);
    if (tur === 'memleket') kimlik.memleket = r.pick(digerleri.map((x) => KADRO[x].memleket));
  }
  return {
    id, yaratik, donus, yakin, belirtiler: b, kimlik,
    isi: Math.round((has('isi') ? 28.4 + r() * 4.6 : 35.9 + r() * 1.5) * 10) / 10,
    kalp: has('kalp') ? { bpm: r.chance(0.5) ? 26 : 74, bozuk: true } : { bpm: r.int(66, 104), bozuk: false },
    notlar: {}, // oyuncunun kendi kanaati: test -> 'iyi' | 'kotu'
    sorulan: [], tanik: null, yeni: true,
  };
}

// yakin: yakın plan görselleri hazır olan karakterler (gorsel/yakin.json)
export function yeniOyun(seed, zorluk = 'normal', yakin = Object.keys(KADRO)) {
  const r = rng(seed);
  const s = {
    v: 2, yakin, seed, zorluk, tuz: ZORLUK[zorluk].tuz, ses: 0, gun: 1, faz: 'gunduz', enerji: 0, can: 3, ev: [], kapi: [], sira: 0,
    bekleyen: karistir(r, Object.keys(KADRO)), gidenler: [], oluler: [], defter: [], haber: null, bitti: null,
  };
  // İlk gelenin yakın planı olsun ki oyuncu o testi hemen öğrensin
  const ilk = s.bekleyen.findIndex((id) => yakin.includes(id));
  if (ilk > 1) [s.bekleyen[0], s.bekleyen[ilk]] = [s.bekleyen[ilk], s.bekleyen[0]];
  gunduzBaslat(s);
  return s;
}

export const varMi = (s, yetenek) => s.ev.some((k) => KADRO[k.id].yetenek === yetenek);
export const savunma = (s) => s.ev.length + (varMi(s, 'bekci') ? 1 : 0);
// Bu gece gereken savunma. Bir insana vurursan çığlığı dışarıdakileri çeker, sayı artar.
export const gereken = (s) => GEREKEN[s.gun - 1] + (s.ses || 0);
export const siradaki = (s) => s.kapi[s.sira] || null;

export function gunduzBaslat(s) {
  const z = ZORLUK[s.zorluk];
  const r = rng(s.seed + s.gun * 131);
  const hepsi = Object.keys(BELIRTI);
  const gercek = r.pick(hepsi);
  const dogru = s.gun === 1 || r.chance(z.haber);
  s.faz = 'gunduz';
  s.enerji = z.gunduz + (varMi(s, 'asci') ? 1 : 0);
  s.haber = { gercek, soylenen: dogru ? gercek : r.pick(hepsi.filter((x) => x !== gercek)) };
  s.kapi = [];
  s.sira = 0;
}

export function geceBaslat(s) {
  const z = ZORLUK[s.zorluk];
  const r = rng(s.seed + s.gun * 313);
  const o = (id) => ({ zorluk: s.zorluk, gunun: s.haber.gercek, yakin: s.yakin.includes(id) });
  s.faz = 'gece';
  s.kapi = [];
  s.sira = 0;
  for (let i = 0; i < YENI[s.gun - 1]; i++) {
    const id = s.bekleyen.shift();
    if (id) s.kapi.push(kisiUret(r, id, r.chance(z.oran), o(id)));
  }
  // İlk iki gecede en az bir insan ve bir yaratık olsun ki kural öğrenilebilsin
  if (s.gun === 1 && s.kapi.length === 2 && s.kapi[0].yaratik === s.kapi[1].yaratik) {
    const i = r.int(0, 1);
    s.kapi[i] = kisiUret(r, s.kapi[i].id, !s.kapi[i].yaratik, o(s.kapi[i].id));
  }
  // Geri çevrilenler (bazen ölenler) üçüncü geceden sonra döner
  if (s.gun >= 3) {
    const aday = [...s.gidenler, ...(r.chance(0.3) ? s.oluler : [])];
    if (aday.length) {
      const g = r.pick(aday);
      s.gidenler = s.gidenler.filter((x) => x.id !== g.id);
      const yaratik = g.oldu || g.yaratik || r.chance(0.6);
      s.kapi.push({ ...kisiUret(r, g.id, yaratik, { ...o(g.id), donus: true }), oluyken: !!g.oldu });
      if (g.oldu) s.oluler = s.oluler.filter((x) => x.id !== g.id);
    }
  }
  s.enerji = Math.ceil(z.enerji * s.kapi.length) + (varMi(s, 'asci') ? 1 : 0);
}

export const maliyet = (s, test) => ((test === 'isi' || test === 'kalp') && varMi(s, 'saglik') ? 0 : 1);

// Bir teste bakma hakkı. Daha önce not alınmış teste tekrar bakmak bedavadır.
export function testAc(s, kisi, test) {
  if (!kisi.yakin && GORSEL.includes(test)) return { ok: false, gizli: true };
  if (test in kisi.notlar) return { ok: true, bedava: true };
  const m = maliyet(s, test);
  if (s.enerji < m) return { ok: false };
  s.enerji -= m;
  kisi.notlar[test] = null;
  return { ok: true };
}

export function karar(s, al) {
  const k = siradaki(s);
  if (!k) return { hata: 'Kapıda kimse yok.' };
  if (al) {
    if (s.ev.length >= KAPASITE) return { hata: 'Evde yer kalmadı.' };
    s.ev.push(k);
  } else s.gidenler.push({ id: k.id, yaratik: k.yaratik });
  s.defter.push({ gun: s.gun, id: k.id, yaratik: k.yaratik, al });
  s.sira++;
  return { ok: true, kisi: k };
}

export function disariAt(s, id) {
  const k = s.ev.find((x) => x.id === id);
  if (!k) return { hata: 'Böyle biri yok.' };
  s.ev = s.ev.filter((x) => x !== k);
  if (!k.yaratik) s.gidenler.push({ id, yaratik: false });
  s.defter.push({ gun: s.gun, id, yaratik: k.yaratik, atildi: true });
  return { ok: true, yaratik: k.yaratik };
}

// Kişiyi evden ya da kapıdan düşürür. Kapıdaysa sıra ilerler.
function gonder(s, k, ek) {
  if (s.ev.includes(k)) s.ev = s.ev.filter((x) => x !== k);
  else if (siradaki(s) === k) s.sira++;
  s.defter.push({ gun: s.gun, id: k.id, yaratik: k.yaratik, al: false, ...ek });
}

// Tuz: kesin sonuç verir ama sayılıdır. Yaratık yanıp kaçar (sonra dönebilir), insana bir şey olmaz.
export function tuzAt(s, k) {
  if (!(s.tuz > 0)) return { hata: 'Tuz kalmadı.' };
  if (k.tuzlu) return { hata: 'Bunu zaten denedin.' };
  s.tuz--;
  if (!k.yaratik) { k.tuzlu = true; return { ok: true, yaratik: false }; }
  s.gidenler.push({ id: k.id, yaratik: true });
  gonder(s, k, { tuz: true });
  return { ok: true, yaratik: true };
}

// Maşa: sınırsızdır ama geri dönüşü yoktur. Yaratık ölür, bir daha gelmez.
export function masaVur(s, k) {
  if (!k.yaratik) s.ses = (s.ses || 0) + 1;
  gonder(s, k, { masa: true });
  return { ok: true, yaratik: k.yaratik };
}

const IPUCU = {
  cins: (k) => (KADRO[k.id].cins === 'E' ? 'Kapıdan bir erkek sesi geliyordu.' : 'Kapıdan bir kadın sesi geliyordu.'),
  yas: (k) => (KADRO[k.id].yas >= 45 ? 'Yürüyüşü ağırdı, yaşlıca biri gibi.' : 'Adımları hızlıydı, genç biri gibi.'),
};
const tersi = (tip, k) => IPUCU[tip]({ id: Object.keys(KADRO).find((x) => IPUCU[tip]({ id: x }) !== IPUCU[tip](k)) });

export function geceBitir(s) {
  const r = rng(s.seed + s.gun * 555 + 1);
  const olay = [];
  let baskin = false;
  let saldiran = null;
  const once = s.can;

  if (savunma(s) < gereken(s)) {
    s.can--;
    baskin = true;
    olay.push({ tip: 'baskin', metin: 'Gece pencereyi zorladılar. Evde sesi çıkacak kadar insan yoktu. Omzunda dört parmak izi var.' });
  }
  for (const k of s.ev) k.tanik = null;
  for (const y of s.ev.filter((x) => x.yaratik)) {
    const insan = s.ev.filter((x) => !x.yaratik);
    if (!insan.length) {
      s.can -= 2;
      saldiran = y.id;
      olay.push({ tip: 'saldiri', id: y.id, metin: `Gözünü açtığında ${KADRO[y.id].ad} yatağının başındaydı. Ne zamandır orada durduğunu bilmiyorsun.` });
      break;
    }
    if (y.yeni && r.chance(0.35)) { olay.push({ tip: 'ses', metin: 'Gece koridorda biri yürüdü. Kapının önünde durdu. Sonra geri döndü.' }); continue; }
    const kurban = r.pick(insan);
    s.ev = s.ev.filter((x) => x !== kurban);
    s.oluler.push({ id: kurban.id, oldu: true });
    olay.push({ tip: 'olum', id: kurban.id, metin: `${KADRO[kurban.id].ad} sabaha çıkmadı. Yatağı ıslaktı ve göl kokuyordu.` });
    const tip = r.pick(['cins', 'yas']);
    for (const t of s.ev) if (r.chance(0.7)) t.tanik = t.yaratik ? tersi(tip, y) : IPUCU[tip](y);
  }
  for (const k of s.ev) k.yeni = false;
  if (!olay.length) olay.push({ tip: 'sakin', metin: 'Gece sessiz geçti. Kimse kaybolmadı.' });

  const y = s.ev.filter((x) => x.yaratik).length;
  const i = s.ev.length - y;
  let bitti = null;
  if (s.can <= 0) bitti = 'olum';
  else if (y >= 3 && y > i) bitti = 'ele';
  else if (s.gun >= SON_GUN) bitti = y ? 'sizdi' : i >= 3 ? 'iyi' : i ? 'buruk' : 'yalniz';
  s.bitti = bitti;
  if (!bitti) { s.gun++; s.ses = 0; gunduzBaslat(s); }
  return { olay, baskin, saldiran, bitti, canKaybi: once - s.can };
}
