import * as M from './metin.js';

// Her belirti tek bir testte ortaya çıkar; TV bu anahtarları duyurur.
export const SIGNS = {
  disFazla: { test: 'gorsel', sec: 'yuz' },
  gozDikey: { test: 'gorsel', sec: 'yuz' },
  parmak6: { test: 'gorsel', sec: 'el' },
  golgeYok: { test: 'gorsel', sec: 'golge' },
  isiDusuk: { test: 'arac', sec: 'isi' },
  aynaYok: { test: 'arac', sec: 'ayna' },
  gumusYanik: { test: 'arac', sec: 'gumus' },
  isikParlar: { test: 'arac', sec: 'isik' },
  tuhafCevap: { test: 'sorgu', sec: 'gece' },
  celiski: { test: 'belge', sec: 'kimlik' },
  belgeSahte: { test: 'belge', sec: 'kimlik' },
};

const TEN = [0xf1c8a4, 0xd9a47a, 0xb67d56, 0x8a5a3c, 0xe8b896];
const SAC = [0x1b1410, 0x3a2a1c, 0x6b4a2b, 0x8a8a8a, 0x120d0a];
const KIYAFET = [0x5b6b4a, 0x7a3b3b, 0x3b4a7a, 0x6b5b3a, 0x444444, 0x7a6a8a];

// Saf fonksiyon: r (rng) ve opts aynıysa aynı ziyaretçi çıkar.
export function generateVisitor(r, { id, yaratik = false, gunBelirtisi = null, belirtiSayi = [2, 3], decoy = 0.3 }) {
  const ad = r.pick(M.ISIM);
  const soyad = r.pick(M.SOYISIM);
  const yas = r.int(19, 68);
  const memleket = r.pick(M.MEMLEKET);
  const meslek = r.pick(M.MESLEK);
  const belge = { isim: `${ad} ${soyad}`, yas, memleket, meslek, gecmis: false };
  const beyan = { yas, memleket, meslek };

  const belirtiler = [];
  if (yaratik) {
    const keys = Object.keys(SIGNS);
    const n = r.int(belirtiSayi[0], belirtiSayi[1]);
    if (gunBelirtisi) belirtiler.push(gunBelirtisi);
    while (belirtiler.length < n) {
      const k = r.pick(keys);
      if (!belirtiler.includes(k)) belirtiler.push(k);
    }
  }
  const has = (k) => belirtiler.includes(k);

  if (has('celiski')) {
    const f = r.pick(['memleket', 'yas', 'meslek']);
    if (f === 'yas') beyan.yas = yas + r.int(3, 9);
    else if (f === 'memleket') beyan.memleket = r.pick(M.MEMLEKET.filter((x) => x !== memleket));
    else beyan.meslek = r.pick(M.MESLEK.filter((x) => x !== meslek));
  }

  // İnsanlarda yanıltıcı ama zararsız belirtiler
  let tedirgin = false;
  let ates = false;
  if (!yaratik && r.chance(decoy)) {
    const d = r.pick(['ates', 'belgeGecmis', 'tedirgin']);
    if (d === 'ates') ates = true;
    else if (d === 'belgeGecmis') belge.gecmis = true;
    else tedirgin = true;
  }

  const isiC = has('isiDusuk') ? 30.5 + r() * 2 : ates ? 38.3 + r() * 0.8 : 36.3 + r() * 0.7;

  return {
    id,
    ad,
    soyad,
    yas,
    memleket,
    meslek,
    belge,
    beyan,
    selam: r.pick(M.SELAM),
    gece: r.pick(M.GECE),
    tuhaf: r.pick(M.TUHAF),
    tedirgin,
    sahteTip: r.int(0, 1),
    isiC,
    belirtiler,
    yaratik,
    gorunum: { ten: r.pick(TEN), sac: r.pick(SAC), kiyafet: r.pick(KIYAFET), boy: 0.92 + r() * 0.2, kilo: 0.9 + r() * 0.25 },
    bulgular: [],
  };
}
