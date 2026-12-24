import { rng } from './rng.js';
import { generateVisitor, SIGNS } from './gen.js';
import * as M from './metin.js';

export const KAPASITE = 5;
export const MALIYET = { sorgu: 1, gorsel: 1, arac: 2, belge: 1 };
export const ZORLUK = {
  kolay: { enerji: 12, yaratik: 0.25, tv: 0.9, belirtiSayi: [3, 3], decoy: 0.15 },
  normal: { enerji: 10, yaratik: 0.35, tv: 0.75, belirtiSayi: [2, 3], decoy: 0.3 },
  zor: { enerji: 8, yaratik: 0.45, tv: 0.6, belirtiSayi: [2, 2], decoy: 0.45 },
};

const uret = (s, yaratik, gunBelirtisi) => {
  const id = s.nextId++;
  const z = ZORLUK[s.zorluk];
  return generateVisitor(rng(s.seed + id * 7919), { id, yaratik, gunBelirtisi, belirtiSayi: z.belirtiSayi, decoy: z.decoy });
};

export function yeniOyun(seed, zorluk = 'normal') {
  const s = {
    seed, zorluk, gun: 1, faz: 'gunduz', enerji: 0, evdekiler: [], kapi: [], sira: 0,
    olenler: 0, terk: 0, gunBelirtisi: null, tvGosterilen: null, nextId: 1, bitti: null,
  };
  const n = zorluk === 'zor' ? 3 : 2;
  for (let i = 0; i < n; i++) s.evdekiler.push(uret(s, zorluk === 'zor' && i === 2, null));
  gunduzBaslat(s);
  return s;
}

export function gunduzBaslat(s) {
  const z = ZORLUK[s.zorluk];
  const r = rng(s.seed + s.gun * 131);
  const keys = Object.keys(SIGNS);
  s.faz = 'gunduz';
  s.enerji = Math.ceil(z.enerji / 2);
  s.gunBelirtisi = r.pick(keys);
  s.tvGosterilen = r.chance(z.tv) ? s.gunBelirtisi : r.pick(keys.filter((k) => k !== s.gunBelirtisi));
  s.kapi = [];
  s.sira = 0;
}

export function geceBaslat(s) {
  const z = ZORLUK[s.zorluk];
  const r = rng(s.seed + s.gun * 313);
  const sayi = 3 + (s.gun >= 4 ? 1 : 0) + (s.zorluk === 'zor' ? 1 : 0);
  const flags = Array.from({ length: sayi }, () => r.chance(z.yaratik + s.gun * 0.02));
  if (!flags.some(Boolean)) flags[r.int(0, sayi - 1)] = true;
  s.faz = 'gece';
  s.enerji = z.enerji;
  s.sira = 0;
  s.kapi = flags.map((f) => uret(s, f, s.gunBelirtisi));
}

export const siradaki = (s) => s.kapi[s.sira] || null;

function sonuc(v, test, sec) {
  const has = (k) => v.belirtiler.includes(k);
  const b = v.belge;
  switch (test) {
    case 'sorgu':
      if (sec === 'memleket') return `"Memleketim ${v.beyan.memleket}."`;
      if (sec === 'yas') return `"${v.beyan.yas} yaşındayım."`;
      if (sec === 'meslek') return `"Mesleğim: ${v.beyan.meslek.toLocaleLowerCase('tr')}."`;
      return has('tuhafCevap') ? v.tuhaf : v.tedirgin ? M.TEDIRGIN : v.gece;
    case 'gorsel':
      if (sec === 'yuz') return `${has('disFazla') ? 'Ağzında iki sıra diş var.' : 'Dişleri normal.'} ${has('gozDikey') ? 'Gözbebekleri dikey bir yarık gibi.' : 'Gözleri normal.'}`;
      if (sec === 'el') return has('parmak6') ? 'Elinde altı parmak var.' : 'Elinde beş parmak var.';
      return has('golgeYok') ? 'Işığın altında yerde gölgesi yok.' : 'Gölgesi yere düşüyor.';
    case 'arac':
      if (sec === 'isi') return `Ateş ölçer: ${v.isiC.toFixed(1)} °C.`;
      if (sec === 'ayna') return has('aynaYok') ? 'Aynada yansıması yok.' : 'Aynada yansıması görünüyor.';
      if (sec === 'gumus') return has('gumusYanik') ? 'Gümüş kaşığa dokununca teni cızırdadı.' : 'Gümüş kaşığa dokundu, bir şey olmadı.';
      return has('isikParlar') ? 'Fenerin ışığında gözleri hayvan gibi parladı.' : 'Gözleri fenerin ışığında normal.';
    default: {
      const foto = has('belgeSahte') ? (v.sahteTip ? 'Fotoğraf yüzüne hiç benzemiyor.' : 'Mühür bulanık, kâğıt dün basılmış gibi.') : 'Fotoğraf yüzüne benziyor.';
      return `Kimlik: ${b.isim}, ${b.yas} yaşında, ${b.memleket}, ${b.meslek.toLocaleLowerCase('tr')}. ${foto}${b.gecmis ? ' Geçerlilik tarihi geçmiş.' : ''}`;
    }
  }
}

export function testYap(s, hedef, test, sec) {
  const eski = hedef.bulgular.find((x) => x.test === test && x.sec === sec);
  if (eski) return { ok: true, metin: eski.metin, bedava: true };
  const m = MALIYET[test];
  if (s.enerji < m) return { ok: false, metin: 'Çok yorgunsun, odaklanamıyorsun.' };
  s.enerji -= m;
  const metin = sonuc(hedef, test, sec);
  hedef.bulgular.push({ test, sec, metin });
  return { ok: true, metin };
}

export function karar(s, k) {
  const v = siradaki(s);
  if (!v) return { hata: 'Kapıda kimse yok.' };
  let mesaj;
  if (k === 'al') {
    if (s.evdekiler.length >= KAPASITE) return { hata: 'Ev dolu. Önce birini dışarı atmalısın.' };
    s.evdekiler.push(v);
    mesaj = `${v.ad} içeri girdi.`;
  } else {
    if (!v.yaratik && s.evdekiler.length < KAPASITE) s.terk++; // ev doluyken göndermek seçim sayılmaz
    mesaj = `${v.ad} karanlığa doğru yürüdü...`;
  }
  s.sira++;
  return { mesaj };
}

export function disariAt(s, id) {
  const v = s.evdekiler.find((x) => x.id === id);
  if (!v) return { hata: 'Böyle biri yok.' };
  s.evdekiler = s.evdekiler.filter((x) => x !== v);
  if (!v.yaratik) s.terk++;
  return { mesaj: v.yaratik ? `${v.ad} tıslayarak karanlığa kayboldu. Doğru karardı.` : `${v.ad} yalvara yalvara kapıdan çıktı...` };
}

export function geceyiBitir(s) {
  const r = rng(s.seed + s.gun * 555 + 1);
  const olaylar = [];
  let scare = false;
  let bitti = null;
  const yaratiklar = s.evdekiler.filter((x) => x.yaratik);
  for (const _ of yaratiklar) {
    const insanlar = s.evdekiler.filter((x) => !x.yaratik);
    if (!insanlar.length) { bitti = 'kotu_olum'; scare = true; break; }
    const kurban = r.pick(insanlar);
    if (r.chance(0.55)) {
      s.evdekiler = s.evdekiler.filter((x) => x !== kurban);
      s.olenler++;
      scare = true;
      olaylar.push(`${kurban.ad} sabah odasında ölü bulundu.`);
    } else {
      kurban.yaratik = true; // oyuncu bunu doğrudan öğrenmez
      olaylar.push(M.SES_GECE);
    }
  }
  if (!olaylar.length && !bitti) olaylar.push(M.SESSIZ_GECE);
  if (!bitti) {
    const y = s.evdekiler.filter((x) => x.yaratik).length;
    if (s.evdekiler.length > 0 && y * 2 > s.evdekiler.length) bitti = 'kotu_ele';
  }
  if (!bitti && s.gun >= 7) {
    const insan = s.evdekiler.filter((x) => !x.yaratik).length;
    bitti = insan >= 3 && s.terk <= 4 ? 'iyi' : 'notr';
  }
  s.bitti = bitti;
  if (bitti === 'kotu_ele') scare = true;
  if (!bitti) { s.gun++; gunduzBaslat(s); }
  return { olaylar, scare, bitti };
}
