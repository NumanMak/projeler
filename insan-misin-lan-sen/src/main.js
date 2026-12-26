import { dunyaKur } from './dunya.js';
import * as Sim from './sim.js';
import * as Ses from './ses.js';
import * as Kayit from './kayit.js';
import { KADRO, YETENEK, BELIRTI, GUN_BASI, SON, YIL, TUZ_LAF } from './veri.js';

const $ = (id) => document.getElementById(id);
const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });
const canvas = $('oyun');
const TEST_AD = { dis: 'Dişlerini göster', goz: 'Gözlerine bak', el: 'Ellerini uzat', isi: 'Ateşini ölç', kalp: 'Kalbini dinle', kimlik: 'Kimliğini iste' };
const SORU = { kim: 'Kimsin?', neden: 'Bu saatte ne işin var?', yalniz: 'Yalnız mısın?' };

let D; // 3D dünya
let S = null; // oyun durumu
let mod = 'sayfa'; // sayfa | serbest | kapi | yakin
let zorluk = 'normal';
let yakinlar = [];
let gorusme = null; // { kisi, yer: 'kapi' | 'ev', acik }
let caldi = false; // kapı çaldı, bakılmayı bekliyor
let kesik = null; // elektrik kesikken: onarılınca çağrılacak devam
let oturum = 0; // eski zamanlayıcılar yeni oyuna karışmasın
let kilitVardi = false;
let yaziZ = 0;
const tus = new Set();
let dokunmatik = matchMedia('(pointer: coarse)').matches; // telefon ve tablet
const cubuk = { id: null, x: 0, y: 0 }; // sol başparmak: yürüme, -1 ile 1 arası
const bakis = { id: null, x: 0, y: 0 }; // sağ başparmak: bakma

// ---------- Arayüz ----------
let bildirimZ;
function bildir(metin, sn = 4) {
  const b = $('bildirim'); b.textContent = metin; b.classList.add('acik');
  clearTimeout(bildirimZ); bildirimZ = setTimeout(() => b.classList.remove('acik'), sn * 1000);
}
const perde = (a) => $('perde').classList.toggle('acik', a);
function kilitle() {
  if (dokunmatik || mod !== 'serbest' || document.pointerLockElement) return;
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* sürükleyerek bakma yedekte */ }
}
function kilitBirak() { kilitVardi = false; parmakBirak(); if (document.pointerLockElement) document.exitPointerLock(); }

function sayfa(html, { sinif = '', bagla = {} } = {}) {
  mod = 'sayfa'; kilitBirak(); tus.clear();
  const p = $('sayfa'); p.className = sinif; p.hidden = false; p.scrollTop = 0;
  p.innerHTML = `<div class="ic">${html}</div>`;
  for (const [id, f] of Object.entries(bagla)) p.querySelector('#' + id).onclick = f;
  hudGizle(true);
}
function sayfaKapat() { $('sayfa').hidden = true; mod = 'serbest'; hudGizle(false); hud(); kilitle(); }
const hudGizle = (g) => { for (const i of ['hud', 'gorev', 'nisan']) $(i).hidden = g; $('dokun').hidden = g || !dokunmatik; if (g) $('istem').hidden = true; };

function hud() {
  if (!S) return;
  const gerek = Sim.gereken(S); const var_ = Sim.savunma(S);
  $('hud').innerHTML = `<strong>${S.gun}. ${S.faz === 'gece' ? 'gece' : 'gün'}</strong>
    <i>Sağlık</i><span class="${S.can < 2 ? 'az' : ''}">${'●'.repeat(S.can)}${'○'.repeat(3 - S.can)}</span><br>
    <i>Enerji</i>${S.enerji}<br><i>Evdekiler</i>${S.ev.length} / ${Sim.KAPASITE}<br>
    <i>Savunma</i><span class="${var_ < gerek ? 'az' : ''}">${var_} / ${gerek} gerekli</span><br>
    <i>Tuz</i>${S.tuz} avuç`;
  let g;
  if (kesik) g = 'Elektrik kesildi. Sigorta koridorun sonunda.' + (dokunmatik ? '' : ' Fener: F');
  else if (S.faz === 'gunduz') g = S.tvIzlendi ? 'Evdekilerle konuş. Hazır olunca yatağa git, geceyi başlat.' : 'Oturma odasındaki televizyona bak.';
  else if (caldi) g = 'Kapı çalıyor.';
  else g = Sim.siradaki(S) ? 'Gece. Bekle.' : 'Bu gece başka gelen yok. Yatağa git.';
  $('gorev').textContent = g;
  Ses.ortam({ gece: S.faz === 'gece', kapiAcik: gorusme?.yer === 'kapi' && gorusme.acik, tv: D.durum.tv && D.durum.elektrik });
}

async function irkilt(id) {
  const y = $('yuz'); y.style.backgroundImage = `url(gorsel/yuz-${id}.jpg)`; y.hidden = false;
  Ses.ciglik(); D.durum.sarsinti = 3;
  await bekle(950); y.hidden = true;
}

// Kapı açılırken korkutma. Tür rastgele seçilir ve kisi.yaratik'a bakılmaz: korkutma kimin insan olduğunu ele vermez.
let sonGiris = null;
function girisSec(kisi) {
  if (kisi.oluyken) return 'bos';
  if (sonGiris && Math.random() < 0.25) return (sonGiris = null); // bazen hiçbir şey olmaz, hangisi olacağını bilemezsin
  const kalan = ['cak', 'bos', 'savrul'].filter((x) => x !== sonGiris);
  return (sonGiris = kalan[Math.floor(Math.random() * kalan.length)]);
}
const carp = (guc) => { Ses.zipla(guc); Object.assign(D.durum, { flas: 1, zum: 1, korku: 1.3 * guc, sarsinti: 1.9 * guc, titre: 0.5 }); };
// Bir göz kırpması kadar başka bir yüz. İnsanda da çıkar: uykusuzsun, gözün seni aldatıyor.
async function anYuz(id) { const y = $('yuz'); y.style.backgroundImage = `url(gorsel/yuz-${id}.jpg)`; y.hidden = false; await bekle(240); y.hidden = true; anlat('Bir an yüzü başkaydı. Uykusuzluktan olmalı.'); }
async function giris(tur, g) {
  const dur = async (ms) => { await bekle(ms); return gorusme !== g; };
  const { id } = g.kisi;
  if (tur === 'cak' || tur === 'bos') await new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = `gorsel/yuz-${id}.jpg`; }); // çarpma anında hazır olsun
  if (tur === 'cak') {
    D.kapiAc(true, 2.6); Ses.gicirti(1); Ses.sus(1.1); D.durum.titre = 0.6; D.hareket(id, 'cak');
    if (await dur(1060)) return; carp(1); await anYuz(id); await dur(1500);
  } else if (tur === 'bos') {
    D.kapiAc(true, 2.6); Ses.gicirti(1.2); Ses.sus(2.7); D.hareket(id, 'bos');
    if (await dur(1150)) return; anlat('Kimse yok.'); Ses.fisilti(7);
    if (await dur(1460)) return; carp(1.1); await anYuz(id); await dur(1500);
  } else if (tur === 'savrul') {
    Ses.sus(0.6); if (await dur(420)) return;
    D.kapiAc(true, 15); D.hareket(id, 'savrul'); Ses.gumle(); Ses.kapan(); if (await dur(110)) return; carp(0.85); await dur(1700);
  } else { D.kapiAc(true); Ses.gicirti(); await dur(1100); }
}
// Tam ekran yüz; sahne geçilirse gösterilmez
async function yuzCak(id, ms) {
  if (atla) return; const y = $('yuz'); y.style.backgroundImage = `url(gorsel/yuz-${id}.jpg)`; y.hidden = false;
  Ses.ciglik(); D.durum.sarsinti = 3; await sb(ms); y.hidden = true;
}

// ---------- Gece sahneleri ----------
// Sahnedeki beklemeler Boşluk ya da tıklamayla geçilir; geçilince kalan sahne hemen biter.
let atla = false; let atlaF = null;
const sb = (ms) => (atla ? Promise.resolve() : new Promise((r) => { const bit = () => { clearTimeout(z); atlaF = null; r(); }; const z = setTimeout(bit, ms); atlaF = bit; }));
const gecSahne = () => { if (atlaF) { atla = true; atlaF(); } };
const kapak = (a, sn = 0.5) => { const k = $('kapak'); k.className = ''; k.style.setProperty('--sn', `${sn}s`); k.style.setProperty('--a', a); };
const YATAK = { tavan: [4.9, 0.98, 4.3, 0.75, 0.75, 62], kapi: [4.9, 0.98, 4.3, 1.07, 0.06, 50], cam: [4.55, 1.3, 3.55, -1.17, 0.06, 50] };

const sahne = {
  async uyku() { // tavana bak, kapıya dön, dal
    D.sahneKamera(YATAK.tavan); kapak(1, 0); perde(false); Ses.solu();
    await sb(1300); D.sahneKamera(YATAK.kapi, 1.6); await sb(900);
    kapak(0.15, 0.5); Ses.solu(); await sb(650); kapak(0.6, 0.6); await sb(800); kapak(0, 0.9); await sb(1000);
  },
  async ses() { // koridordan biri geçer, kapında durur
    D.sahneKamera(YATAK.kapi); D.sahneKisi('biri', 'kenan', 0.35, 0.7); Ses.uzakAdim(4); kapak(0.5, 1); await sb(700);
    D.sahneYuru('biri', 0.35, 2.2, 0.85); await sb(2300); Ses.nabizTek(); kapak(0.85, 0.3); await sb(1100); D.hareket('biri', 'segir'); await sb(900);
    Ses.uzakAdim(3); D.sahneYuru('biri', 0.35, 0.5, 0.9); await sb(1500); kapak(0, 0.7); await sb(800);
  },
  async olum(id) { // kurban kapıya kadar gelir, karanlık onu geri çeker
    D.sahneKamera(YATAK.kapi); D.sahneKisi('kurban', id, 0.7, 2.25, { karart: 0.35 }); Ses.gicirti(0.8); kapak(0.7, 0.7); await sb(1300);
    Ses.nabizTek(); D.hareket('kurban', 'cekil'); Ses.insanBagir(KADRO[id].ses); D.durum.titre = 1.6; await sb(760); Ses.gumle(); D.durum.sarsinti = 0.9; await sb(700);
    D.sahneSil('kurban'); D.sahneKisi('biri', 'kenan', 0.35, 1.2); D.sahneYuru('biri', 0.7, 2.25, 0.8); kapak(0.95, 0.3); await sb(1700);
    Ses.nabizTek(); D.hareket('biri', 'segir'); await sb(1000); kapak(0, 0.25); await sb(700);
  },
  async baskin() { // yatak odası penceresi zorlanır
    D.sahneKamera(YATAK.kapi); Ses.camVur(); kapak(0.8, 0.3); await sb(450); D.sahneKisi('cam', 'kenan', 6.85, 2.62); D.sahneKamera(YATAK.cam, 5); await sb(1300); // doğrulup cama bakarsın
    for (let i = 1; i <= 3; i++) {
      D.hareket('cam', 'yuklen'); await sb(110); Ses.camVur(); D.durum.sarsinti = 0.5 + i * 0.35; if (i > 1) { Ses.camCatla(); D.camCatla(i - 1); } kapak(1, 0.15); await sb(950 - i * 150);
    }
    Ses.nabizTek(); D.sahneSil('cam'); D.sahneKisi('cam', 'kenan', 6.6, 2.7, { karart: 0, poz: 'yanik' }); D.durum.simsek = 1; D.hareket('cam', 'yuklen'); Ses.yaratikBagir(95); D.durum.korku = 0.9; D.durum.sarsinti = 1.6; D.camCatla(3); Ses.camCatla(); await sb(750); kapak(0, 0.12); await sb(900);
  },
  async saldiri(id) { // her göz kırpışta biraz daha yakın
    D.sahneKamera(YATAK.kapi);
    for (const [x, z, karart, sn] of [[0.75, 2.25, 0.9, 1500], [2.2, 2.95, 0.75, 1000]]) {
      D.sahneSil(); D.sahneKisi('o', id, x, z, { karart }); Ses.nabizTek(); kapak(0.75, 0.35); await sb(sn); Ses.solu(true); kapak(0, 0.14); await sb(420);
    }
    D.sahneSil(); D.sahneKisi('o', id, 4.0, 3.82, { karart: 0.2 }); D.sahneKamera([5, 0.98, 4.38, 1.07, 0.4, 62]); D.hareket('o', 'egilbak'); Ses.nabizTek(); kapak(1, 0.4); await sb(1100); Ses.nabizTek(); await sb(1000);
    D.sahneSil(); D.sahneKisi('o', id, 4.0, 3.82, { karart: 0, poz: 'yanik' }); D.durum.simsek = 1; D.hareket('o', 'saldir'); Ses.yaratikBagir(KADRO[id].ses); D.durum.korku = 1.3; D.durum.sarsinti = 1.2; await sb(520);
  },
  async ele(idler) { // hepsi yatağın çevresinde
    const diz = (ek) => { D.sahneSil(); [[3.3, 3.9], [3.5, 2.75], [4.45, 2.2], [2.1, 3.1]].forEach(([x, z], i) => { if (idler[i]) D.sahneKisi('e' + i, idler[i], x, z, ek); }); };
    kapak(0, 0); D.sahneKamera([5, 0.98, 4.38, 0.86, 0.2, 74]); diz({ karart: 0.55 });
    Ses.gerilim(); kapak(0.9, 1.4); await sb(2600);
    diz({ karart: 0, poz: 'yanik' }); D.durum.simsek = 1; Ses.gumle(); D.durum.korku = 0.8; idler.forEach((_, i) => D.hareket('e' + i, 'egilbak')); Ses.nabizTek(); await sb(1500);
  },
  // Geri çevrilen yaratık kapıya yüklenir; aralıktan yüzü görünür, sen iter kapatırsın.
  async zorla(id) {
    const { ses } = KADRO[id]; new Image().src = `gorsel/yuz-${id}.jpg`; D.sahneKamera([0.62, 1.55, -3.45, 0.17, -0.02, 46], 5); await sb(1100);
    Ses.kol(); for (let i = 0; i < 5; i++) { D.kapiVur(0.12); await sb(130); } await sb(700);
    for (const g of [0.7, 0.9]) { Ses.kapiTok(1.4); D.kapiVur(g); D.durum.sarsinti = g; D.durum.titre = 0.3; await sb(620); }
    D.sahneKisi('o', id, 0.19, -5.5, { karart: 0.1, poz: 'yanik' }); Ses.gumle(); Ses.gicirti(0.9); D.kapiVur(1.1); D.kapiAralik(0.64); D.durum.sarsinti = 1.8; D.durum.korku = 0.8; await sb(220);
    Ses.yaratikBagir(ses); D.hareket('o', 'yuklen'); await sb(520); D.kapiAralik(0.42); await sb(260); D.kapiAralik(0.62); D.hareket('o', 'yuklen'); D.durum.sarsinti = 1; await sb(480);
    Ses.sus(0.5); D.elektrik(false); Ses.salter(); await sb(420); await yuzCak(id, 620); D.elektrik(true); D.durum.titre = 0.8; // ışık gider, yüzü tam karşında
    D.kapiAralik(0); await sb(130); Ses.kapan(); Ses.kilit(); D.kapiVur(0.5); D.durum.sarsinti = 1; await sb(250); D.sahneSil(); await sb(500); Ses.gulus(ses); await sb(1900);
    Ses.sus(1.2); await sb(1000); Ses.kapiTok(1.8); Ses.gumle(); D.kapiVur(1.3); D.durum.sarsinti = 1.6; await sb(800); // gitti sanırsın, son bir kez vurur
  },
};
function sahneBas() { atla = false; $('gec').hidden = false; }
function sahneSon() { atlaF = null; $('gec').hidden = true; $('kapak').className = 'acik'; D.sahneSil(); D.kapiAralik(0); D.camCatla(0); $('yuz').hidden = true; }
const tokla = (sert = 1) => { Ses.kapiTok(sert); for (const ms of [0, 340, 680]) setTimeout(() => D.kapiVur(0.16 * sert), ms); };

// ---------- Konuşma ----------
function soyle(kisi, metin) {
  const k = KADRO[kisi.id]; const no = ++yaziZ;
  $('soz').querySelector('b').textContent = kisi.tanindi || gorusme?.yer === 'ev' ? `${k.ad}, ${k.is.toLocaleLowerCase('tr')}` : 'Kapıdaki';
  const p = $('soz').querySelector('p'); p.textContent = '';
  let i = 0;
  const yaz = () => {
    if (no !== yaziZ) return;
    i++; p.textContent = metin.slice(0, i);
    if (i % 4 === 1 && /\p{L}/u.test(metin[i - 1])) { Ses.hece(k.ses, kisi.belirtiler.includes('hikaye') && Math.random() < 0.06); D.durum.konus = 0.45; }
    if (i < metin.length) setTimeout(yaz, /[.?!]/.test(metin[i - 1]) ? 260 : metin[i - 1] === ',' ? 130 : 27);
  };
  yaz();
}
const anlat = (metin) => { yaziZ++; $('soz').querySelector('b').textContent = ''; $('soz').querySelector('p').textContent = metin; };

const dugme = (id, ad, f, { sag = '', sinif = '', kapali = false } = {}) => ({ id, ad, f, sag, sinif, kapali });
function eylemler(gruplar, kararlar = []) {
  const e = $('eylem'); e.innerHTML = '';
  const yap = (b, kap) => {
    const el = document.createElement('button'); el.id = 'e-' + b.id; el.className = b.sinif; el.disabled = b.kapali;
    el.innerHTML = `<span>${b.ad}</span><span>${b.sag}</span>`; el.onclick = () => { Ses.tik(); b.f(el); }; kap.append(el);
  };
  for (const [ad, sag, liste] of gruplar) {
    if (!liste.length) continue;
    const h = document.createElement('h3'); h.innerHTML = `<span>${ad}</span><span>${sag}</span>`; e.append(h);
    liste.forEach((b) => yap(b, e));
  }
  const k = document.createElement('div'); k.className = 'karar'; kararlar.forEach((b) => yap(b, k)); e.append(k);
}
function defterCiz(kisi) {
  const satir = Object.entries(kisi.notlar).filter(([, v]) => v).map(([t, v]) => {
    const deger = t === 'isi' ? kisi.isi.toFixed(1).replace('.', ',') + ' °C' : v === 'kotu' ? 'tuhaf' : 'normal';
    return `<div><span>${BELIRTI[t].ad}</span><span class="${v}">${deger}</span></div>`;
  });
  if (kisi.tuzlu) satir.push('<div><span>Tuz</span><span class="iyi">yanmadı</span></div>');
  $('defter').innerHTML = satir.join('');
}

function testler(kisi) {
  const biten = (t) => kisi.notlar[t];
  const d = (t) => { const m = Sim.maliyet(S, t); return dugme(t, TEST_AD[t], () => testEt(kisi, t), { sag: biten(t) ? '✓' : m ? '' : 'bedava', sinif: biten(t) ? 'bitti' : '', kapali: !(t in kisi.notlar) && S.enerji < m }); };
  const bak = kisi.yakin ? ['dis', 'goz', 'el'].map(d) : [dugme('gizli', 'Işığa yaklaşmıyor', () => {}, { kapali: true })];
  return [['Bak', '', bak], ['Ölç', '', ['isi', 'kalp', 'kimlik'].map(d)]];
}
const kullan = (kisi) => ['Kullan', '', [
  dugme('tuz', 'Tuz at', () => tuzAt(kisi), { sag: kisi.tuzlu ? '✓' : `${S.tuz} avuç`, sinif: kisi.tuzlu ? 'bitti' : '', kapali: !S.tuz || !!kisi.tuzlu }),
  dugme('masa', 'Maşayla vur', (el) => { if (el.dataset.emin) masaVur(kisi); else { el.dataset.emin = 1; el.firstChild.textContent = 'Emin misin? Vur'; } }),
]];
function gorusmeCiz() {
  const { kisi, yer, acik } = gorusme;
  $('kapi').hidden = false; hudGizle(true); $('hud').hidden = false; hud(); defterCiz(kisi);
  if (yer === 'kapi' && !acik) {
    eylemler([], [dugme('ac', 'Kapıyı aç', kapiyiAc), dugme('yok', 'Açma', () => kararVer(false), { sinif: 'hayir' })]);
    return;
  }
  const enerji = `enerji ${S.enerji}`;
  const t = testler(kisi); t[0][1] = enerji;
  if (yer === 'kapi') {
    const sor = Object.entries(SORU).map(([k, ad]) => dugme(k, ad, () => sorKapi(k), { sinif: kisi.sorulan.includes(k) ? 'bitti' : '' }));
    const dolu = S.ev.length >= Sim.KAPASITE;
    eylemler([['Sor', '', sor], ...t, kullan(kisi)], [dugme('al', dolu ? 'Evde yer yok' : 'İçeri al', () => kararVer(true), { kapali: dolu }), dugme('gonder', 'Kapıyı kapat', () => kararVer(false), { sinif: 'hayir' })]);
  } else {
    const k = KADRO[kisi.id];
    eylemler([['Konuş', '', [
      dugme('sohbet', 'Nasılsın?', () => { soyle(kisi, k.ev[(S.gun + kisi.sorulan.length) % k.ev.length]); kisi.sorulan.push('ev'); }),
      dugme('tanik', 'Dün gece ne duydun?', () => soyle(kisi, kisi.tanik ? `Bir şey duydum. ${kisi.tanik}` : 'Bir şey duymadım. Uyumuşum.')),
      dugme('neden', 'Baştan anlat, nasıl geldin?', () => soyle(kisi, kisi.belirtiler.includes('hikaye') ? k.celiski : k.neden)),
    ]], ...t, kullan(kisi)], [dugme('ayril', 'Yanından ayrıl', gorusmeBitir), dugme('at', 'Evden çıkar', (el) => {
      if (el.dataset.emin) disariAt(kisi); else { el.dataset.emin = 1; el.firstChild.textContent = 'Emin misin? Evden çıkar'; }
    }, { sinif: 'hayir' })]);
  }
}
function gorusmeBitir() {
  yaziZ++; $('kapi').hidden = true; gorusme = null; D.kamera('serbest'); mod = 'serbest'; hudGizle(false); hud(); kilitle();
}

// ---------- Tuz ve maşa ----------
// Yaratık ya da vurulan insan gittikten sonra: kapıysa kapanır ve sıradaki gelir, evse yeri boşalır
async function gittiSonrasi(g, o, metin) {
  if (g.yer === 'kapi') { D.kapiAc(false); await bekle(520); Ses.kapan(); if (o !== oturum) return; D.ziyaretci(null); }
  gorusmeBitir(); D.evdekiler(S.ev.map((x) => x.id)); bildir(metin, 6); hud();
  if (g.yer === 'kapi') sonraki(o);
}
async function tuzAt(kisi) {
  const g = gorusme; const o = oturum; const k = KADRO[kisi.id]; const r = Sim.tuzAt(S, kisi);
  if (r.hata) { anlat(r.hata); return; }
  $('eylem').innerHTML = ''; anlat(''); hud();
  Ses.savur(); D.tuzSavur(kisi.id); D.hareket(kisi.id, r.yaratik ? 'yan' : 'irkil');
  await bekle(200); if (o !== oturum) return; Ses.tuzSes();
  if (!r.yaratik) {
    Ses.insanBagir(k.ses); await bekle(1300); if (o !== oturum) return;
    soyle(kisi, TUZ_LAF[(k.yas + S.gun) % TUZ_LAF.length]); gorusmeCiz(); return;
  }
  Ses.cizirti(2.2); Ses.yaratikBagir(k.ses); D.durum.sarsinti = 1; D.durum.korku = 0.6; D.durum.titre = 0.5; anlat('Tuz değdiği yeri yakıyor.');
  await bekle(1150); if (o !== oturum) return; Ses.gumle(); D.durum.sarsinti = 2.4; D.durum.korku = 1.2; // üstüne atılır
  await bekle(720); if (o !== oturum) return; Ses.kacis();
  await bekle(950); if (o !== oturum) return;
  await gittiSonrasi(g, o, `${kisi.tanindi || g.yer === 'ev' ? k.ad : 'O şey'} insan değildi. Yanarak kaçtı. Geri gelebilir.`);
}
async function masaVur(kisi) {
  const g = gorusme; const o = oturum; const k = KADRO[kisi.id]; const r = Sim.masaVur(S, kisi);
  const ad = kisi.tanindi || g.yer === 'ev' ? k.ad : 'Kapıdaki';
  $('eylem').innerHTML = ''; anlat(''); hud();
  D.masaSavur(); Ses.savur(); D.hareket(kisi.id, r.yaratik ? 'kul' : 'yigil');
  await bekle(300); if (o !== oturum) return; Ses.darbe(); D.durum.sarsinti = 1.8;
  if (r.yaratik) {
    D.kivilcim(kisi.id); D.durum.korku = 1; D.durum.titre = 1.2; Ses.yaratikBagir(k.ses); Ses.cizirti(3); anlat('Demir etine yapıştı. İçinden duman çıkıyor.');
    await bekle(3300); if (o !== oturum) return;
    await gittiSonrasi(g, o, `${ad} insan değildi. Geriye bir avuç kül kaldı. Bu bir daha gelmez.`);
  } else {
    Ses.insanBagir(k.ses); anlat('Kan sıcak ve kırmızı. İnsanmış.');
    await bekle(2300); if (o !== oturum) return;
    await gittiSonrasi(g, o, `${ad} insandı. Çığlığını dışarıdakiler duydu. Bu gece bir kişilik daha savunma gerek.`);
  }
}

// ---------- Kapı ----------
function kapiyaBak() {
  const kisi = Sim.siradaki(S);
  mod = 'kapi'; kilitBirak(); tus.clear(); caldi = false;
  gorusme = { kisi, yer: 'kapi', acik: false };
  D.ziyaretci(kisi.id, !kisi.belirtiler.includes('nefes')); D.kamera('delik'); D.hareket(kisi.id, 'gel');
  if (kisi.yakin) for (const t of ['dis', 'goz', 'el']) new Image().src = gorselYol(kisi, t);
  Ses.kilit(); Ses.solu(); gorusmeCiz();
  const k = KADRO[kisi.id];
  if (kisi.oluyken) anlat(`Bu ${k.ad}. Ama ${k.ad} bu evde öldü.`);
  else if (kisi.donus) anlat(`Bu yüzü tanıyorsun. ${k.ad} geri dönmüş.`);
  else anlat('Gözetleme deliğinden bakıyorsun.');
}
async function kapiyiAc() {
  const g = gorusme; g.acik = true;
  D.kamera('kapi'); Ses.kilit(); $('eylem').innerHTML = ''; anlat(''); hud();
  await giris(girisSec(g.kisi), g);
  if (gorusme !== g) return;
  gorusmeCiz();
  const k = KADRO[g.kisi.id];
  if (g.kisi.oluyken) g.kisi.tanindi = true;
  soyle(g.kisi, g.kisi.donus ? `Beni tanıdın mı? ${g.kisi.yaratik ? 'Yine ben. Bu sefer açarsın.' : 'Yine ben. Bütün gece ağacın altında bekledim.'} ${k.selam}` : k.selam);
}
function sorKapi(soru) {
  const { kisi } = gorusme; const k = KADRO[kisi.id];
  if (!kisi.sorulan.includes(soru)) kisi.sorulan.push(soru);
  if (soru === 'kim') { kisi.tanindi = true; soyle(kisi, `Adım ${k.ad} ${k.soyad}. ${k.yas} yaşındayım. Memleket ${k.memleket}.`); }
  if (soru === 'neden') soyle(kisi, kisi.belirtiler.includes('hikaye') ? k.celiski : k.neden);
  if (soru === 'yalniz') soyle(kisi, k.yalniz);
  gorusmeCiz();
}
async function kararVer(al) {
  const g = gorusme; const r = Sim.karar(S, al);
  if (r.hata) { bildir(r.hata); return; }
  const o = oturum; const k = KADRO[g.kisi.id];
  $('eylem').innerHTML = '';
  if (al) { g.kisi.tanindi = true; soyle(g.kisi, k.gir); await bekle(900 + k.gir.length * 34); if (o === oturum) await bekle(D.hareket(g.kisi.id, 'gir')); } else if (g.acik) { soyle(g.kisi, k.yalvar); await bekle(700 + k.yalvar.length * 32); if (o === oturum) await bekle(D.hareket(g.kisi.id, 'git') * 0.6); }
  if (o !== oturum) return;
  if (g.acik) { D.kapiAc(false); await bekle(520); Ses.kapan(); }
  D.ziyaretci(null);
  gorusmeBitir();
  if (al) {
    D.evdekiler(S.ev.map((x) => x.id));
    bildir(k.yetenek ? `${k.ad} artık evde. ${YETENEK[k.yetenek]}` : `${k.ad} artık evde.`, 6);
  } else if (g.kisi.yaratik && Math.random() < 0.4) {
    mod = 'sayfa'; kilitBirak(); tus.clear(); hudGizle(true); sahneBas(); await sahne.zorla(g.kisi.id); if (o !== oturum) return;
    sahneSon(); D.kamera('serbest'); mod = 'serbest'; hudGizle(false); kilitle(); bildir('Kapıyı omzunla kapattın. Dışarıda güldü.');
  } else bildir('Ayak sesleri yağmurda kayboldu.');
  hud(); sonraki(o);
}

function sonraki(o) {
  if (!Sim.siradaki(S)) { setTimeout(() => { if (o === oturum && S.faz === 'gece') hud(); }, 50); return; }
  const cal = () => setTimeout(() => {
    if (o !== oturum || S.faz !== 'gece') return;
    caldi = true; tokla(); D.durum.titre = 0.25; hud();
    const tekrar = () => setTimeout(() => { if (o === oturum && caldi) { tokla(1.15); tekrar(); } }, 11000);
    tekrar();
  }, 4000 + Math.random() * 4000);
  // Ustasız evde bazen ziyaretçiler arasında elektrik gider
  if (S.sira > 0 && !Sim.varMi(S, 'usta') && !S.kesildi && (S.gun === 2 || Math.random() < 0.4)) {
    S.kesildi = true;
    setTimeout(() => { if (o === oturum) elektrikKes(cal); }, 3500);
  } else cal();
}
function elektrikKes(devam) {
  kesik = devam; D.durum.titre = 0.7;
  setTimeout(() => {
    if (!kesik) return;
    D.elektrik(false); D.durum.titre = 0; Ses.salter(); Ses.gerilim();
    D.siluet(D.oyuncu.z > 1 ? [0, -3.4] : [0, 3.3]); hud();
  }, 700);
}
function siluetKontrol() { // yaklaşınca ya da fenerle bakınca kaybolur
  if (!kesik || D.durum.elektrik || kesik.gitti) return;
  const hz = D.siluetZ(); if (hz === null) return;
  const { x, z } = D.oyuncu;
  if (Math.abs(x) < 1 && Math.abs(z - hz) < (D.durum.fener ? 3.6 : 2.4)) { kesik.gitti = true; D.siluet(null); Ses.gumle(); Ses.uzakAdim(4); D.durum.sarsinti = 0.8; }
}
function sigorta() {
  if (!kesik) { bildir('Sigortalar yerinde.'); return; }
  const d = kesik; kesik = null; D.elektrik(true); D.siluet(null); D.durum.titre = 0.5; Ses.salter(); bildir('Işıklar geldi.'); hud(); d();
}

// ---------- Testler ----------
const gorselYol = (kisi, t) => `gorsel/${t}-${kisi.id}-${kisi.belirtiler.includes(t) ? 'y' : 'i'}.jpg`;
function testEt(kisi, t) {
  if (!Sim.testAc(S, kisi, t).ok) { anlat('Gözlerin kapanıyor. Bu kadarına gücün yok.'); return; }
  yaziZ++; mod = 'yakin';
  const y = $('yakin'); y.hidden = false;
  let durdur = () => {};
  const aciklama = { dis: 'Feneri gezdir. Arka dişlere bak.', goz: 'Feneri gezdir. Gözbebeklerine bak.', el: 'Feneri gezdir. Parmaklara ve tırnaklara bak.', isi: 'İnsan: 35,5 ile 37,5 arası.', kalp: 'İnsan: 60 ile 110 arası, düzenli.', kimlik: '' }[t];
  if (t === 'isi') y.innerHTML = '<div class="olcer"><output>--,-</output></div>';
  else if (t === 'kalp') y.innerHTML = '<canvas class="nabiz" width="1360" height="440"></canvas>';
  else if (t === 'kimlik') {
    const k = KADRO[kisi.id]; const n = kisi.kimlik;
    y.innerHTML = `<div class="nufus ${k.cins}"><h4>Nüfus cüzdanı</h4><img src="gorsel/foto-${n.foto}.jpg" alt="Kimlik fotoğrafı">
      <dl><dt>Soyadı</dt><dd>${k.soyad}</dd><dt>Adı</dt><dd>${k.ad}</dd><dt>Doğum yılı</dt><dd>${n.dogum}</dd><dt>Doğum yeri</dt><dd>${n.memleket}</dd><dt>Mesleği</dt><dd>${k.is}</dd></dl></div>
      <p class="aciklama beyan">Söylediği: ${k.ad} ${k.soyad}, ${k.yas} yaşında, ${k.memleket}. Yıl ${YIL}.</p>`;
    Ses.kagit();
  } else y.innerHTML = `<div class="mercek"><img src="${gorselYol(kisi, t)}" alt="${BELIRTI[t].ad} yakın plan"></div>`;
  y.insertAdjacentHTML('beforeend', `<p class="aciklama">${aciklama}</p><div class="yargi"><button class="dugme" id="y-iyi">Normal görünüyor</button><button class="dugme sup" id="y-kotu">Bir tuhaflık var</button></div>`);
  const m = y.querySelector('.mercek');
  if (m) m.onpointerdown = m.onpointermove = (e) => { const r = m.getBoundingClientRect(); const ust = e.pointerType === 'touch' ? 50 : 0; /* ışık parmağın altında kalmasın */ m.style.setProperty('--x', `${((e.clientX - r.left) / r.width) * 100}%`); m.style.setProperty('--y', `${((e.clientY - ust - r.top) / r.height) * 100}%`); };
  if (t === 'isi') {
    const out = y.querySelector('output'); let v = 22; const z = setInterval(() => {
      v += (kisi.isi - v) * 0.16; if (Math.abs(kisi.isi - v) < 0.06) { v = kisi.isi; clearInterval(z); Ses.bip(); } out.textContent = v.toFixed(1).replace('.', ',');
    }, 70); durdur = () => clearInterval(z);
  }
  if (t === 'kalp') durdur = nabizCiz(y.querySelector('canvas'), kisi.kalp);
  const bitir = (v) => { durdur(); Ses.tik(); kisi.notlar[t] = v; y.hidden = true; y.innerHTML = ''; mod = 'kapi'; anlat(''); gorusmeCiz();
    if (kisi.yaratik && kisi.belirtiler.includes(t) && Math.random() < 0.35) { D.hareket(kisi.id, 'segir'); Ses.hece(KADRO[kisi.id].ses * 0.5, true); } };
  $('y-iyi').onclick = () => bitir('iyi'); $('y-kotu').onclick = () => bitir('kotu');
}
function nabizCiz(cv, kalp) {
  const g = cv.getContext('2d'); let x = 0; let atis = -9; let eskiY = 250; let dur = false; let son = performance.now();
  const kes = Ses.kalp(kalp, () => { atis = performance.now(); });
  g.lineWidth = 5; g.lineCap = 'round';
  const ciz = (z) => {
    if (dur) return; requestAnimationFrame(ciz);
    for (let q = Math.max(son, z - 120); q < z; q += 5) nokta(q + 5);
    son = z;
  };
  const nokta = (z) => { // her 5 ms için bir nokta
    const yx = x + 1.2; const f = z - atis; const e = (m, w, h) => h * Math.exp(-(((f - m) / w) ** 2));
    const y = 260 - (e(40, 22, 28) - e(82, 9, 30) + e(104, 11, 190) - e(128, 11, 60) + e(270, 42, 45)) + Math.random() * 3;
    g.fillStyle = '#07100a'; g.fillRect(x + 4, 0, 46, 440);
    g.strokeStyle = '#6fdc8c'; g.beginPath(); g.moveTo(x, eskiY); g.lineTo(yx, y); g.stroke();
    x = yx; eskiY = y; if (x > 1360) x = 0;
  };
  g.fillStyle = '#07100a'; g.fillRect(0, 0, 1360, 440); requestAnimationFrame(ciz);
  return () => { dur = true; kes(); };
}

// ---------- Evdekiler ----------
function evdeKonus(id) {
  const kisi = S.ev.find((k) => k.id === id); if (!kisi) return;
  mod = 'kapi'; kilitBirak(); tus.clear(); gorusme = { kisi, yer: 'ev', acik: true };
  D.kamera('kisi', id); gorusmeCiz(); soyle(kisi, KADRO[id].ev[S.gun % 3]);
}
async function disariAt(kisi) {
  const o = oturum; const k = KADRO[kisi.id]; $('eylem').innerHTML = '';
  const r = Sim.disariAt(S, kisi.id);
  if (r.yaratik) { anlat(`${k.ad} hiçbir şey söylemiyor. Başını yana eğiyor.`); await bekle(2200); if (o !== oturum) return; await irkilt(kisi.id); } else { soyle(kisi, k.yalvar); await bekle(1500 + k.yalvar.length * 34); }
  if (o !== oturum) return;
  gorusmeBitir(); Ses.gicirti(0.8); setTimeout(Ses.kapan, 900); D.evdekiler(S.ev.map((x) => x.id)); hud();
  bildir(r.yaratik ? `İnsan değildi. ${k.ad} dört ayak üstünde ağaçlara koştu.` : `${k.ad} insandı. Kapıyı arkasından sen kilitledin.`, 6);
}

// ---------- Gün akışı ----------
function tvAc() {
  S.tvIzlendi = true; D.durum.tv = true; hud();
  const gerek = Sim.gereken(S);
  sayfa(`<div class="tvkare"></div><p>“${BELIRTI[S.haber.soylenen].haber}”</p>
    ${gerek ? `<p>“Yalnız kalmayın. Bu gece bir evde en az ${gerek} kişi olsun.”</p>` : ''}
    <p class="kucuk">${S.gun === 1 ? 'Bu haber doğrulandı.' : 'Yayın her zaman doğru değil. Tek habere güvenip karar verme.'}</p>
    <div class="dugmeler"><button class="dugme ana" id="kapat">Kalk</button></div>`, { sinif: 'saydam', bagla: { kapat: sayfaKapat } });
}
function yatak() {
  if (S.faz === 'gunduz') {
    const gerek = Sim.gereken(S);
    sayfa(`<h2>Akşamı bekle</h2><p>Hava kararınca kapı çalmaya başlayacak.${S.enerji && S.ev.length ? ' Evdekileri kontrol etmek için hâlâ enerjin var.' : ''}</p>
      ${gerek ? `<p>Sabaha çıkmak için evde en az ${gerek} kişilik savunma gerek. Şu an ${Sim.savunma(S)}.</p>` : ''}
      <div class="dugmeler"><button class="dugme ana" id="evet">Geceyi başlat</button><button class="dugme" id="hayir">Henüz değil</button></div>`,
    { sinif: 'saydam', bagla: { evet: geceyeGir, hayir: sayfaKapat } });
  } else if (kesik) bildir('Bu karanlıkta uyunmaz.');
  else if (Sim.siradaki(S)) bildir('Gece daha bitmedi.');
  else uyu();
}
async function geceyeGir() {
  const o = ++oturum; $('sayfa').hidden = true; perde(true); await bekle(1200); // sayfa hemen gizlenir: çift tık geceyi iki kez başlatmasın
  if (o !== oturum) return;
  Sim.geceBaslat(S); S.kesildi = false; D.durum.tv = false; D.faz(true);
  Object.assign(D.oyuncu, { x: 0, z: 1.2, yaw: 0, pitch: 0 });
  sayfaKapat(); perde(false); Ses.gerilim();
  bildir(S.gun === 1 ? 'İlk gece. Kapı çalınca git ve bak.' : 'Hava karardı.'); sonraki(o);
}
async function uyu() {
  const o = ++oturum; mod = 'sayfa'; kilitBirak(); tus.clear(); hudGizle(true); perde(true);
  const r = Sim.geceBitir(S);
  await bekle(1000); if (o !== oturum) return;
  D.durum.fener = false; D.uyku(true); sahneBas(); await sahne.uyku();
  const ele = S.ev.filter((k) => k.yaratik).map((k) => k.id);
  for (const x of r.olay) {
    if (o !== oturum) return;
    if (x.tip === 'sakin') continue;
    await sahne[x.tip](x.id); D.sahneSil();
  }
  if (r.bitti === 'ele') await sahne.ele(ele);
  if (o !== oturum) return;
  const yuz = r.saldiran || ((r.bitti === 'olum' || r.bitti === 'ele') && (ele[0] || 'kenan'));
  if (yuz) await irkilt(yuz);
  if (o !== oturum) return;
  // sabah: gözünü yatakta açarsın
  kapak(0, 0); sahneSon(); $('kapak').className = ''; D.uyku(false); D.faz(false); D.elektrik(true); D.evdekiler(S.ev.map((x) => x.id));
  Object.assign(D.oyuncu, { x: 3.75, z: 3.4, yaw: 1.2, pitch: 0 }); D.sahneKamera(YATAK.kapi); Ses.ortam({ gece: false });
  perde(false); atla = false; $('gec').hidden = false;
  await sb(700); kapak(0.35, 0.8); await sb(900); kapak(0.1, 0.3); await sb(350); kapak(1, 0.8); await sb(1200);
  if (o !== oturum) return;
  sahneSon();
  sayfa(`<h2>Sabah</h2>${r.olay.map((x) => `<p>${x.metin}</p>`).join('')}<div class="dugmeler"><button class="dugme ana" id="devam">Devam et</button></div>`, { sinif: 'saydam', bagla: { devam: () => (r.bitti ? bitis(r.bitti) : gunBasi()) } });
  if (!r.bitti) { S.tvIzlendi = false; Kayit.kaydet(S); } else Kayit.sil();
}
function gunBasi() {
  sayfa(`<h2>${S.gun}. gün</h2><p>${GUN_BASI[S.gun - 1]}</p><div class="dugmeler"><button class="dugme ana" id="devam">Kalk</button></div>`, { sinif: 'saydam', bagla: { devam: () => { D.kamera('serbest'); sayfaKapat(); } } });
}
function bitis(tip) {
  const [bas, metin] = SON[tip]; const tekil = new Map(S.defter.map((d) => [d.id + d.gun + (d.atildi || d.tuz || d.masa ? 'a' : ''), d]));
  const satir = [...tekil.values()].map((d) => `<tr><td><img src="gorsel/foto-${d.id}.jpg" alt=""></td><td>${KADRO[d.id].ad}</td><td>${d.gun}. ${d.masa ? 'gün maşayla vurdun' : d.tuz ? 'gün tuzla kaçırdın' : d.atildi ? 'gün evden çıkardın' : d.al ? 'gece içeri aldın' : 'gece geri çevirdin'}</td><td class="${d.yaratik ? 'y' : ''}">${d.yaratik ? 'insan değildi' : 'insandı'}</td></tr>`).join('');
  const dogru = [...tekil.values()].filter((d) => (d.al ? !d.yaratik : d.yaratik)).length;
  sayfa(`<h2>${bas}</h2><p>${metin}</p><p class="kucuk">${tekil.size} kararın ${dogru} tanesi doğruydu.</p><table class="dokum">${satir}</table><div class="dugmeler"><button class="dugme ana" id="menu">Ana menü</button></div>`, { bagla: { menu } });
}

// ---------- Menü ----------
const KURAL = `<dl class="kural"><dt>Gece</dt><dd>Kapı çalınca delikten bak, aç, soru sor, kontrol et. Sorular bedava, kontroller enerji harcar.</dd>
  <dt>Kural</dt><dd>Bir tuhaflık tesadüf olabilir. İki tuhaflık olamaz. İnsan olmayanların her zaman en az iki belirtisi vardır.</dd>
  <dt>Belirtiler</dt><dd>Diş, göz, el, ateş, nabız, kimlik, çelişkili hikâye. Bir de soğukta buhar çıkarmayan nefes.</dd>
  <dt>Kapı</dt><dd>Kapı açılırken gördüğün ani şeyler ipucu değildir. İnsan da yaratık da seni ürkütebilir.</dd>
  <dt>Tuz</dt><dd>Yaratığı yakar ve kaçırır, insana bir şey yapmaz. Yedi güne sayılı avuç var.</dd>
  <dt>Maşa</dt><dd>Yaratığı küle çevirir, bir daha dönmez. İnsana vurursan çığlığı ötekileri çeker, o gece savunma bir artar.</dd>
  <dt>Kalabalık</dt><dd>Ev boş kalırsa pencereleri zorlarlar. Yanlış kişiyi alırsan geceleri birini öldürür.</dd>
  <dt>Gündüz</dt><dd>Televizyona bak, evdekileri kontrol et, şüphelendiğini çıkar.</dd></dl>`;
function menu() {
  oturum++; S = null; gorusme = null; Ses.ortam({ gece: false }); kesik = null; caldi = false; perde(false); $('kapi').hidden = true; if (D) { sahneSon(); D.uyku(false); }
  const k = Kayit.yukle();
  sayfa(`<h1>İnsan mısın lan sen?</h1><p>Kasım ${YIL}. Yol kapalı, yağmur dinmiyor, kapı çalıyor. Yedi gece dayan.</p>
    <div class="secenek">${Object.entries(Sim.ZORLUK).map(([z, v]) => `<button data-z="${z}" aria-pressed="${z === zorluk}">${v.ad}</button>`).join('')}</div>
    <div class="dugmeler"><button class="dugme ana" id="yeni">Yeni oyun</button>${k ? `<button class="dugme" id="devam">Devam et, ${k.gun}. gün</button>` : ''}<button class="dugme" id="nasil">Nasıl oynanır</button></div>
    <p class="kucuk" style="margin-top:28px">Kulaklık tak. Oyunda ani ses ve görüntüler var.</p>`,
  { sinif: 'menu', bagla: { yeni: () => basla(Sim.yeniOyun(Date.now() % 1e9, zorluk, yakinlar), true), nasil, ...(k && { devam: () => basla(k, false) }) } });
  $('sayfa').querySelectorAll('[data-z]').forEach((b) => { b.onclick = () => { zorluk = b.dataset.z; menu(); }; });
}
const TUSLAR = () => (dokunmatik ? '<p class="kucuk">Yürümek için ekranın sol yarısına basıp sürükle, sonuna kadar itersen hızlanırsın. Bakmak için sağ yarıda parmağını kaydır. Kapı, televizyon ya da yatağa yaklaşınca çıkan düğmeye dokun.</p>' : '<p class="kucuk"><kbd>W A S D</kbd>yürü &nbsp; <kbd>Fare</kbd>bak &nbsp; <kbd>E</kbd>etkileşim &nbsp; <kbd>F</kbd>fener &nbsp; <kbd>Shift</kbd>hızlı &nbsp; <kbd>Esc</kbd>duraklat</p>');
function nasil() { sayfa(`<h2>Nasıl oynanır</h2>${KURAL}${TUSLAR()}<div class="dugmeler"><button class="dugme ana" id="geri">Geri</button></div>`, { bagla: { geri: menu } }); }
function basla(durum, yeni) {
  oturum++; S = durum; S.tuz ??= Sim.ZORLUK[S.zorluk].tuz; zorluk = S.zorluk; kesik = null; caldi = false; gorusme = null; Ses.baslat();
  D.faz(false); D.elektrik(true); D.ziyaretci(null); D.siluet(null); D.kapiAc(false); D.uyku(false); sahneSon(); D.kamera('serbest'); D.evdekiler(S.ev.map((x) => x.id));
  Object.assign(D.durum, { tv: true, fener: false }); Object.assign(D.oyuncu, { x: 0, z: 1.2, yaw: 0.5, pitch: 0 });
  if (yeni) { Kayit.kaydet(S); sayfa(`<h2>1. gün</h2><p>${GUN_BASI[0]}</p>${KURAL}${TUSLAR()}<div class="dugmeler"><button class="dugme ana" id="devam">Başla</button></div>`, { bagla: { devam: sayfaKapat } }); } else gunBasi();
}
function duraklat() {
  sayfa(`<h2>Duraklatıldı</h2>${TUSLAR()}<p class="kucuk">Oyun her sabah kaydedilir.</p><div class="dugmeler"><button class="dugme ana" id="devam">Devam et</button><button class="dugme" id="cik">Ana menü</button></div>`, { sinif: 'saydam', bagla: { devam: sayfaKapat, cik: menu } });
}

// ---------- Girdi ----------
function etiket(id) {
  if (!id) return null;
  if (id === 'kapi') return caldi ? 'Delikten bak' : null;
  if (id === 'tv') return S.faz === 'gunduz' ? 'Haberleri izle' : null;
  if (id === 'yatak') return S.faz === 'gunduz' ? 'Akşamı bekle' : 'Uyu';
  if (id === 'sigorta') return kesik ? 'Sigortayı kaldır' : null;
  if (id === 'ayna') return 'Aynaya bak';
  return `${KADRO[id.slice(5)].ad} ile konuş`;
}
const AYNA = ['Yüzün solgun. Ama senin.', 'Gözbebeklerine bakıyorsun. Yuvarlak. Bir daha bakıyorsun.', 'Dişlerini sayıyorsun. Sonra vazgeçiyorsun.', 'Yansıman seninle aynı anda göz kırptı. Sanırım.', 'Nefesin camı buğulandırıyor. İyi.', 'Bir an kim olduğunu düşünmen gerekti.', 'Adını yüksek sesle söylüyorsun. Tanıdık geliyor.'];
function etkilesim() {
  const id = D.yakin(); if (!etiket(id)) return;
  if (id === 'kapi') kapiyaBak(); else if (id === 'tv') tvAc(); else if (id === 'yatak') yatak(); else if (id === 'sigorta') sigorta();
  else if (id === 'ayna') bildir(AYNA[S.gun - 1]); else evdeKonus(id.slice(5));
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (atlaF && e.code === 'Space') { e.preventDefault(); gecSahne(); return; }
  if (e.code === 'Escape' && mod === 'serbest' && !document.pointerLockElement) { duraklat(); return; }
  if (mod !== 'serbest') return;
  tus.add(e.code);
  if (e.code === 'KeyE') etkilesim();
  if (e.code === 'KeyF') { D.durum.fener = !D.durum.fener; Ses.tik(); }
});
addEventListener('keyup', (e) => tus.delete(e.code));
addEventListener('blur', () => { tus.clear(); parmakBirak(); });

// Dokunmatik: sol yarı yürüme çubuğu, sağ yarı bakış
function dokunmatikYap(v) {
  dokunmatik = v; document.documentElement.classList.toggle('dok', v); $('dokun').hidden = !v || mod !== 'serbest';
  if (!v) parmakBirak(); if (S) hud();
}
function parmakBirak() {
  cubuk.id = bakis.id = null; cubuk.x = cubuk.y = 0; const c = $('cubuk'); c.classList.remove('acik'); c.removeAttribute('style'); c.firstChild.removeAttribute('style');
}
const CAP = 52; // çubuğun piksel yarıçapı
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !dokunmatik) dokunmatikYap(true); }, true);
addEventListener('keydown', (e) => { if (dokunmatik && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE'].includes(e.code)) dokunmatikYap(false); }, true);
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || mod !== 'serbest') return;
  if (e.clientX < innerWidth / 2 && cubuk.id === null) {
    Object.assign(cubuk, { id: e.pointerId, ox: e.clientX, oy: e.clientY });
    const c = $('cubuk'); c.classList.add('acik'); c.style.left = `${e.clientX}px`; c.style.top = `${e.clientY}px`;
  } else if (bakis.id === null) Object.assign(bakis, { id: e.pointerId, x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', (e) => {
  if (mod !== 'serbest') return;
  if (e.pointerId === cubuk.id) {
    let x = (e.clientX - cubuk.ox) / CAP; let y = (e.clientY - cubuk.oy) / CAP; const u = Math.hypot(x, y); if (u > 1) { x /= u; y /= u; }
    Object.assign(cubuk, u < 0.15 ? { x: 0, y: 0 } : { x, y }); $('cubuk').firstChild.style.transform = `translate(${x * CAP}px, ${y * CAP}px)`;
  } else if (e.pointerId === bakis.id) { D.bak((e.clientX - bakis.x) * 2.4, (e.clientY - bakis.y) * 2.4); bakis.x = e.clientX; bakis.y = e.clientY; }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => {
  if (e.pointerId === bakis.id) bakis.id = null;
  if (e.pointerId === cubuk.id) { const b = bakis.id; parmakBirak(); bakis.id = b; }
});
$('istem').onclick = () => { if (mod === 'serbest') etkilesim(); };
$('d-fener').onclick = () => { D.durum.fener = !D.durum.fener; Ses.tik(); };
$('d-dur').onclick = () => { if (mod === 'serbest') duraklat(); };
if (dokunmatik) dokunmatikYap(true);
document.addEventListener('mousemove', (e) => { if (mod === 'serbest' && !dokunmatik && (document.pointerLockElement === canvas || e.buttons)) D.bak(e.movementX, e.movementY); });
canvas.addEventListener('click', () => (atlaF ? gecSahne() : kilitle()));
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) kilitVardi = true; else if (kilitVardi && mod === 'serbest') duraklat(); });

let sonT = 0;
function dongu(ms) {
  requestAnimationFrame(dongu);
  const t = ms / 1000; const ham = t - sonT; const dt = Math.min(0.05, ham); sonT = t;
  if (S) {
    if (mod === 'serbest') {
      const b = (...k) => k.some((x) => tus.has(x)) ? 1 : 0;
      const itis = Math.hypot(cubuk.x, cubuk.y); const hiz = itis ? (itis > 0.95 ? 3.2 : 2.3 * itis) : b('ShiftLeft') ? 3.6 : 2.1;
      if (D.yuru(b('KeyW', 'ArrowUp') - b('KeyS', 'ArrowDown') - cubuk.y, b('KeyD', 'ArrowRight') - b('KeyA', 'ArrowLeft') + cubuk.x, hiz, dt)) Ses.adim();
      siluetKontrol();
      const e = etiket(D.yakin()); $('istem').hidden = !e; if (e && $('istem').dataset.e !== e) { $('istem').dataset.e = e; $('istem').innerHTML = `<kbd>E</kbd>${e}`; }
    }
    D.kaliteAyar(ham); D.guncelle(dt, t); D.ciz();
  }
}

try {
  sayfa('<h2>Yükleniyor</h2><p id="yuk">%0</p>');
  const olcu = await (await fetch('gorsel/olcu.json')).json();
  yakinlar = await (await fetch('gorsel/yakin.json')).json();
  D = await dunyaKur(canvas, olcu, (o) => { $('yuk').textContent = `%${Math.round(o * 100)}`; });
  if (location.search.includes('debug')) window.__oyun = { D, Sim, get S() { return S; }, get mod() { return mod; }, etkilesim, basla, elektrikKes, irkilt, giris, Ses, set gorusme(v) { gorusme = v; }, sahne, kapak, gecSahne };
  menu(); requestAnimationFrame(dongu);
} catch (hata) {
  console.error(hata);
  sayfa('<h2>Oyun açılamadı</h2><p>Tarayıcında donanım hızlandırma kapalı olabilir. Açıp sayfayı yenile. Oyunu <b>baslat.bat</b> ile başlattığından emin ol.</p>');
}
