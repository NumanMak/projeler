import { createWorld } from './world.js';
import { buildPerson, applyReveal } from './model.js';
import * as Sim from './sim.js';
import * as Audio from './audio.js';
import * as Save from './save.js';
import * as M from './metin.js';

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const canvas = $('oyun');

const ZORLUK_AD = { kolay: 'Kolay', normal: 'Normal', zor: 'Zor' };
const TESTLER = [
  { grup: 'Sorgu', t: 'sorgu', items: [['memleket', 'Memleketin neresi?'], ['yas', 'Kaç yaşındasın?'], ['meslek', 'Ne iş yaparsın?'], ['gece', 'Bu saatte dışarıda ne işin var?']] },
  { grup: 'İnceleme', t: 'gorsel', items: [['yuz', 'Yüzüne bak'], ['el', 'Ellerine bak'], ['golge', 'Gölgesine bak']] },
  { grup: 'Araçlar', t: 'arac', items: [['isi', 'Ateş ölç'], ['ayna', 'Ayna tut'], ['gumus', 'Gümüş kaşık'], ['isik', 'Fener tut']] },
  { grup: 'Belge', t: 'belge', items: [['kimlik', 'Kimliğini iste']] },
];

let world;
let S = null; // oyun durumu (JSON'a çevrilebilir, kayıt buna dayanır)
let secZorluk = 'normal';
let oyunda = false;
let modal = false;
let ekranAcik = true;
let kapiCaldi = false;
let oturum = 0;
let aktif = null; // panelde açık olan kişi
let ziyaretciModel = null;
const modeller = new Map(); // evdeki id -> model (kayda girmez)
const keys = new Set();

// ---------- Yardımcılar ----------
function kilitle() {
  if (ekranAcik || modal) return;
  try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* yoksay */ }
}
function ekran(html, bind) {
  const e = $('ekran');
  e.innerHTML = html;
  e.classList.remove('gizli');
  ekranAcik = true;
  if (document.pointerLockElement) document.exitPointerLock();
  if (bind) bind(e);
}
function ekranKapat() { $('ekran').classList.add('gizli'); ekranAcik = false; }
function panelAc(html) {
  const p = $('panel');
  p.innerHTML = html;
  p.classList.remove('gizli');
  modal = true;
  if (document.pointerLockElement) document.exitPointerLock();
}
function panelKapat() { $('panel').classList.add('gizli'); modal = false; aktif = null; kilitle(); }

let bildirimZ;
function bildir(metin, sn = 4) {
  const b = $('bildirim');
  b.textContent = metin;
  b.classList.remove('gizli');
  clearTimeout(bildirimZ);
  bildirimZ = setTimeout(() => b.classList.add('gizli'), sn * 1000);
}
const perde = (a) => $('perde').classList.toggle('acik', a);

function hud() {
  if (!S) return;
  const max = Sim.ZORLUK[S.zorluk].enerji;
  const doluluk = S.faz === 'gece' ? max : Math.ceil(max / 2);
  const pip = '●'.repeat(Math.max(0, S.enerji)) + '○'.repeat(Math.max(0, doluluk - S.enerji));
  $('hud').innerHTML = `<b>GÜN ${S.gun}/7</b> · ${S.faz === 'gece' ? 'GECE' : 'GÜNDÜZ'}<br>Enerji ${pip}<br>Evdekiler ${S.evdekiler.length}/${Sim.KAPASITE}`;
  let h;
  if (S.faz === 'gunduz') h = 'Evdekileri test et, TV\'yi izle, hazır olunca yatakta geceyi başlat.';
  else if (Sim.siradaki(S)) h = kapiCaldi ? 'Kapıda biri var. Kapıya git.' : 'Kapının çalmasını bekle...';
  else h = 'Gece bitti. Yatağa gidip uyu.';
  $('hedef').textContent = h;
}

function evdekileriYenile() {
  modeller.clear();
  const list = S.evdekiler.map((v) => {
    const m = buildPerson(v);
    modeller.set(v.id, m);
    return m;
  });
  world.kisileriKoy(list);
}

// ---------- Etkileşim ----------
function etiket(id) {
  if (!id) return null;
  if (id === 'tv') return '[E] Televizyonu izle';
  if (id === 'yatak') return S.faz === 'gunduz' ? '[E] Geceyi başlat' : '[E] Uyu';
  if (id === 'kapi') return S.faz === 'gece' && kapiCaldi && Sim.siradaki(S) ? '[E] Kapıyı aç' : null;
  const i = +id.slice(3);
  return S.evdekiler[i] ? `[E] ${S.evdekiler[i].ad} ile ilgilen` : null;
}

function etkilesim() {
  const id = world.nearest();
  if (!etiket(id)) return;
  if (id === 'tv') return tvPaneli();
  if (id === 'yatak') return yatakPaneli();
  if (id === 'kapi') return kapiAc();
  gorusmePaneli(S.evdekiler[+id.slice(3)], 'ev');
}

function tvPaneli() {
  Audio.statik();
  const html = S.faz === 'gunduz'
    ? `<h2>📺 Yerel Haber</h2><p class="selam">${esc(M.TV_METIN[S.tvGosterilen])}</p><p class="not">Haberler her zaman doğru olmayabilir.</p>`
    : '<h2>📺</h2><p class="selam">Karlı ekran... Gece yayın yok.</p>';
  panelAc(`<div class="kart">${html}<div class="karar"><button id="kapat">Kapat</button></div></div>`);
  $('kapat').onclick = panelKapat;
}

function yatakPaneli() {
  if (S.faz === 'gunduz') {
    panelAc(`<div class="kart"><h2>Geceyi başlat?</h2><p>Kalan enerjin yeni geceyle yenilenir. Evdekileri test etmek için hâlâ vaktin var.</p>
      <div class="karar"><button class="ana" id="evet">Geceyi başlat</button><button id="hayir">Vazgeç</button></div></div>`);
    $('evet').onclick = () => { panelKapat(); geceBaslat(); };
    $('hayir').onclick = panelKapat;
  } else if (!Sim.siradaki(S)) {
    panelAc(`<div class="kart"><h2>Uyu?</h2><p>Kapı sessiz. Sabaha ne getireceğini göreceksin.</p>
      <div class="karar"><button class="ana" id="evet">Uyu</button><button id="hayir">Vazgeç</button></div></div>`);
    $('evet').onclick = () => { panelKapat(); uyu(); };
    $('hayir').onclick = panelKapat;
  } else {
    bildir('Kapıdaki hâlâ bekliyor, uyuyamazsın.');
  }
}

function geceBaslat() {
  const o = oturum;
  Sim.geceBaslat(S);
  kapiCaldi = false;
  world.setPhase(true);
  Audio.faz(true);
  bildir('Gece çöktü. Kapıyı bekle...');
  hud();
  sonrakiZiyaret(o, 3000);
}

function sonrakiZiyaret(o, ms) {
  if (Sim.siradaki(S)) {
    setTimeout(() => {
      if (o !== oturum || !Sim.siradaki(S) || S.faz !== 'gece') return;
      kapiCaldi = true;
      Audio.tok();
      bildir('Kapı çalıyor...');
      hud();
    }, ms);
  } else {
    bildir('Kapı sessiz. Yatağa gidip uyuyabilirsin.');
  }
}

function kapiAc() {
  const v = Sim.siradaki(S);
  ziyaretciModel = buildPerson(v);
  world.ziyaretciKoy(ziyaretciModel);
  world.kapiAc(true);
  Audio.kapi();
  gorusmePaneli(v, 'kapi');
}

// ---------- Görüşme paneli ----------
function gorusmePaneli(hedef, mod) {
  aktif = { hedef, mod };
  const yapildi = (t, s) => hedef.bulgular.some((b) => b.test === t && b.sec === s);
  const btn = (t, s, ad) => {
    const m = Sim.MALIYET[t];
    const d = yapildi(t, s);
    const dis = !d && S.enerji < m ? 'disabled' : '';
    return `<button data-t="${t}" data-s="${s}" class="${d ? 'yapildi' : ''}" ${dis}>${ad}${d ? '' : ` <i>(${m})</i>`}</button>`;
  };
  const max = Sim.ZORLUK[S.zorluk].enerji;
  const doluluk = S.faz === 'gece' ? max : Math.ceil(max / 2);
  const pip = '●'.repeat(S.enerji) + '○'.repeat(Math.max(0, doluluk - S.enerji));
  const baslik = mod === 'kapi' ? `Kapıdaki: ${esc(hedef.ad)}` : `${esc(hedef.ad)} ${esc(hedef.soyad)} (evde)`;
  const selam = mod === 'kapi' ? `<p class="selam">"${esc(hedef.selam)}"</p>` : '<p class="selam">Odasında seni bekliyor.</p>';
  const gruplar = TESTLER.map((g) => `<div class="grup"><span>${g.grup}</span>${g.items.map(([s, ad]) => btn(g.t, s, ad)).join('')}</div>`).join('');
  const bulgular = hedef.bulgular.map((b) => `<li>${esc(b.metin)}</li>`).join('') || '<li style="opacity:.5">Henüz bir şey öğrenmedin.</li>';
  const dolu = S.evdekiler.length >= Sim.KAPASITE;
  const alt = mod === 'kapi'
    ? `<button class="ana" id="al" ${dolu ? 'disabled' : ''}>İçeri Al${dolu ? ' (ev dolu)' : ''}</button><button id="gonder">Kapıyı Kapat</button>`
    : '<button id="at">Dışarı At</button><button id="kapat">Kapat</button>';
  panelAc(`<div class="kart"><h2>${baslik}</h2>${selam}
    <div class="enerji">Enerji ${pip}</div>${gruplar}
    <ul class="bulgu">${bulgular}</ul>
    <div class="karar">${alt}</div></div>`);
  const p = $('panel');
  p.querySelectorAll('button[data-t]').forEach((b) => {
    b.onclick = () => {
      const r = Sim.testYap(S, hedef, b.dataset.t, b.dataset.s);
      if (!r.ok) bildir(r.metin);
      else Audio.blip();
      const m = mod === 'kapi' ? ziyaretciModel : modeller.get(hedef.id);
      if (m) applyReveal(m, hedef);
      hud();
      gorusmePaneli(hedef, mod);
    };
  });
  if (mod === 'kapi') {
    $('al').onclick = () => kararVer('al');
    $('gonder').onclick = () => kararVer('gonder');
  } else {
    $('at').onclick = () => {
      const r = Sim.disariAt(S, hedef.id);
      panelKapat();
      if (r.mesaj) bildir(r.mesaj);
      Audio.kapi();
      evdekileriYenile();
      hud();
    };
    $('kapat').onclick = panelKapat;
  }
}

function kararVer(k) {
  const v = Sim.siradaki(S);
  const r = Sim.karar(S, k);
  if (r.hata) { bildir(r.hata); return; }
  const o = oturum;
  panelKapat();
  world.kapiAc(false);
  world.ziyaretciKoy(null);
  ziyaretciModel = null;
  kapiCaldi = false;
  Audio.kapi();
  bildir(r.mesaj);
  if (k === 'al') {
    evdekileriYenile();
    if (v.yaratik && Math.random() < 0.4) { world.titret(1.6); Audio.gicirti(); }
  }
  hud();
  sonrakiZiyaret(o, 2200);
}

// ---------- Gece sonu ve sabah ----------
async function uyu() {
  const o = oturum;
  perde(true);
  await bekle(1400);
  if (o !== oturum) return;
  const r = Sim.geceyiBitir(S);
  if (r.scare) { jumpscare(); await bekle(1100); }
  perde(false);
  const liste = r.olaylar.map((t) => `<p>${esc(t)}</p>`).join('');
  ekran(`<h1 style="font-size:36px">GECE SONA ERDİ</h1>${liste}<button class="ana" id="devam">Devam</button>`, () => {
    $('devam').onclick = () => (r.bitti ? bitis(r.bitti) : sabah());
  });
}

function sabah() {
  Save.kaydet(S);
  ekranKapat();
  world.setPhase(false);
  Audio.faz(false);
  kapiCaldi = false;
  evdekileriYenile();
  bildir(M.GUN_NOTU[S.gun - 1], 9);
  hud();
  kilitle();
}

function bitis(tip) {
  Save.sil();
  const son = M.SON[tip];
  const insan = S.evdekiler.filter((x) => !x.yaratik).length;
  ekran(`<h1>${son.baslik}</h1><p>${esc(son.metin)}</p>
    <p class="alt">Hayatta kalan insan: ${insan} · Gece ölenler: ${S.olenler} · Kapıdan döndürülen insan: ${S.terk}</p>
    <button class="ana" id="menu">Ana Menü</button>`, () => { $('menu').onclick = menu; });
  oyunda = false;
}

function jumpscare() {
  const c = $('scare');
  c.width = 320; c.height = 240;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 320, 240);
  g.fillStyle = '#cfc8b4'; g.beginPath(); g.ellipse(160, 120, 90, 110, 0, 0, 7); g.fill();
  g.fillStyle = '#000';
  g.beginPath(); g.ellipse(120, 95, 22, 30, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(200, 95, 22, 30, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.fillRect(118, 80, 3, 28); g.fillRect(198, 80, 3, 28);
  g.beginPath(); g.ellipse(160, 175, 55, 32, 0, 0, 7); g.fill();
  g.fillStyle = '#fff';
  for (let x = 112; x < 210; x += 12) { g.fillRect(x, 148, 6, 14); g.fillRect(x, 188, 6, 14); }
  c.classList.remove('gizli');
  Audio.scare();
  setTimeout(() => c.classList.add('gizli'), 900);
}

// ---------- Menü ve başlangıç ----------
function menu() {
  oyunda = false;
  ['hud', 'hedef', 'nisan', 'istem'].forEach((i) => $(i).classList.add('gizli'));
  const kayit = Save.yukle();
  ekran(`<h1>İNSAN MISIN LAN SEN?</h1>
    <p class="alt">Dışarısı karanlık. Kapıyı çalan insan mı, değil mi? Yedi gece dayan.</p>
    <div class="zorluk">${Object.keys(ZORLUK_AD).map((z) => `<button data-z="${z}" class="${z === secZorluk ? 'sec' : ''}">${ZORLUK_AD[z]}</button>`).join('')}</div>
    <button class="ana" id="yeni">Yeni Oyun</button>
    ${kayit ? `<button id="devam">Devam Et (Gün ${kayit.gun})</button>` : ''}
    <p class="kontrol">WASD: yürü · Fare: bak · E: etkileşim · Shift: koş · Esc: fareyi bırak</p>`, (e) => {
    e.querySelectorAll('[data-z]').forEach((b) => { b.onclick = () => { secZorluk = b.dataset.z; menu(); }; });
    $('yeni').onclick = () => basla(Sim.yeniOyun((Date.now() % 1e9) | 0, secZorluk));
    if (kayit) $('devam').onclick = () => basla(kayit);
  });
}

function basla(durum) {
  oturum++;
  S = durum;
  Audio.baslat();
  ekranKapat();
  oyunda = true;
  kapiCaldi = false;
  world.player.x = 0; world.player.z = 3; world.player.yaw = 0; world.player.pitch = 0;
  world.setPhase(false);
  Audio.faz(false);
  world.kapiAc(false);
  world.ziyaretciKoy(null);
  evdekileriYenile();
  ['hud', 'hedef', 'nisan'].forEach((i) => $(i).classList.remove('gizli'));
  Save.kaydet(S);
  bildir(M.GUN_NOTU[S.gun - 1], 9);
  hud();
  kilitle();
}

// ---------- Girdi ve döngü ----------
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && modal) { panelKapat(); return; }
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'KeyE' && oyunda && !modal && !ekranAcik) etkilesim();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas && oyunda && !modal) world.bak(e.movementX, e.movementY);
});
canvas.addEventListener('click', () => { if (oyunda && !modal && !ekranAcik) kilitle(); });

let son = performance.now();
function dongu(t) {
  const dt = Math.min(0.05, (t - son) / 1000);
  son = t;
  let yuruyor = false;
  if (oyunda && !modal && !ekranAcik && document.pointerLockElement === canvas) {
    const ileri = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
    const sag = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    if (ileri || sag) {
      world.hareket(ileri, sag, keys.has('ShiftLeft') ? 5 : 3, dt);
      yuruyor = true;
    }
  }
  world.update(dt, yuruyor);
  world.render();
  const istem = $('istem');
  const e = oyunda && !modal && !ekranAcik ? etiket(world.nearest()) : null;
  if (e) { istem.textContent = e; istem.classList.remove('gizli'); } else istem.classList.add('gizli');
  requestAnimationFrame(dongu);
}

try {
  world = createWorld(canvas);
  if (location.search.includes('debug')) window.__oyun = { world, get S() { return S; } }; // otomatik test için
  menu();
  requestAnimationFrame(dongu);
} catch (err) {
  ekran(`<h1 style="font-size:32px">WebGL başlatılamadı</h1><p>${esc(err.message)}</p><p class="alt">Tarayıcını güncelle veya donanım hızlandırmayı aç.</p>`);
}
