import { dunyaKur } from './dunya.js';
import * as Sim from './sim.js';
import * as Ses from './ses.js';
import { KADRO, SON } from './veri.js';

const $ = (id) => document.getElementById(id);
const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });
const canvas = $('oyun');
const BAK = { goz: ['Gözlerini incele', 'Gözler'], el: ['Ellerini incele', 'Eller'], dis: ['Dişlerini incele', 'Dişler'] };

let D; let S = null;
let mod = 'sayfa'; // sayfa | serbest | kapi | mesgul
let misafir = null; // kapıdaki kişi
let notlar = {};
let caldi = false;
let oturum = 0; // eski zamanlayıcılar yeni oyuna karışmasın
let kapiAcik = false;
let kilitVardi = false;
let yaziZ = 0;
let bildirimZ;
const tus = new Set();

// ---------- Arayüz ----------
function bildir(metin, sn = 4.5) { const b = $('bildirim'); b.textContent = metin; b.classList.add('acik'); clearTimeout(bildirimZ); bildirimZ = setTimeout(() => b.classList.remove('acik'), sn * 1000); }
const perde = (a) => $('perde').classList.toggle('acik', a);
function kilitle() { if (mod !== 'serbest' || document.pointerLockElement) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* sürükleyerek bakma yedekte */ } }
function kilitBirak() { kilitVardi = false; if (document.pointerLockElement) document.exitPointerLock(); }
function hud() {
  if (!S) return;
  const satir = (ad, n, az) => `<div class="${n <= az ? 'az' : ''}"><i>${ad}</i>${n}</div>`;
  $('hud').innerHTML = `<strong>${S.gun}. ${S.faz === 'gece' ? 'gece' : 'gün'}</strong>${satir('Can', S.can, 1)}${satir('Erzak', S.erzak, 1)}${satir('Su', S.su, 1)}${satir('İlaç', S.ilac, -1)}`;
}
const gorev = (m) => { $('gorev').textContent = m; };
const sesler = () => Ses.ortam({ gece: S?.faz !== 'gun', kapiAcik, tv: D.durum.tv });

function sayfa(html, bagla, kapali = false) {
  mod = 'sayfa'; kilitBirak(); tus.clear();
  const p = $('sayfa'); p.className = kapali ? 'kapali' : ''; p.hidden = false; p.innerHTML = `<div class="ic">${html}</div>`; p.scrollTop = 0;
  for (const [id, f] of Object.entries(bagla)) p.querySelector('#' + id).onclick = f;
  for (const id of ['hud', 'gorev', 'nisan', 'istem', 'kapi']) $(id).hidden = true;
  p.querySelector('button')?.focus();
}
function serbest() {
  mod = 'serbest'; $('sayfa').hidden = true; $('kapi').hidden = true; $('hud').hidden = false; $('gorev').hidden = false; $('nisan').hidden = false;
  D.kamera('serbest'); hud(); kilitle();
}
const TUSLAR = '<div class="tuslar"><span><kbd>W A S D</kbd>yürü</span><span><kbd>Fare</kbd>bak</span><span><kbd>E</kbd>kullan</span><span><kbd>F</kbd>fener</span><span><kbd>Shift</kbd>hızlı</span><span><kbd>Esc</kbd>duraklat</span></div>';

// ---------- Konuşma ----------
async function yaz(kim, metin, ses = 0) {
  const n = ++yaziZ; $('soz').firstElementChild.textContent = kim; const p = $('soz').lastElementChild; p.textContent = '';
  if (!ses) { p.textContent = metin; return; }
  for (let i = 0; i < metin.length; i++) {
    if (n !== yaziZ) return;
    p.textContent += metin[i];
    if (/[aeıioöuü]/i.test(metin[i])) { Ses.hece(ses, misafir && !misafir.insan); D.durum.konus = 0.3; }
    await bekle(/[.,…?!]/.test(metin[i]) ? 170 : 28);
  }
}
function defter() { $('defter').innerHTML = Object.entries(notlar).map(([a, m]) => `<li><span>${a}</span>${m}</li>`).join(''); }

// ---------- Kapı ----------
async function geceBasla() {
  const o = oturum; S.faz = 'gece'; D.faz(true); D.durum.tv = false; sesler(); serbest();
  gorev('Kapının çalınmasını bekle.'); bildir(S.gun === 1 ? 'Gün battı. Apartmanda ses yok. Kapın çalınabilir.' : 'Güneş battı. Merdivenlerden bir ses geldi.');
  await bekle(6000); if (o === oturum) cal();
}
async function cal() {
  const o = oturum;
  misafir = Sim.siradaki(S); if (!misafir) { sabahOl(); return; }
  notlar = {}; D.ziyaretci(misafir.id); caldi = true;
  gorev('Kapı çalıyor. Dürbünden bak.');
  while (caldi && o === oturum) { if (mod === 'serbest') Ses.kapiTok(); await bekle(5200); }
}
function dugmeler(liste, kararlar = []) {
  const e = $('eylem'); e.innerHTML = '';
  const ekle = (kap, [ad, f, sinif = '', kapali = false]) => { const b = document.createElement('button'); b.textContent = ad; b.className = sinif; b.disabled = kapali; b.onclick = () => { if (mod === 'kapi') { Ses.tik(); f(); } }; kap.append(b); };
  for (const x of liste) ekle(e, x);
  const k = document.createElement('div'); k.className = 'karar'; for (const x of kararlar) ekle(k, x); e.append(k);
}
function delik() {
  caldi = false; mod = 'kapi'; kilitBirak(); tus.clear(); D.kamera('delik'); D.durum.fener = false;
  for (const id of ['nisan', 'istem', 'gorev']) $(id).hidden = true;
  $('kapi').hidden = false; defter(); yaz('Dürbünden', misafir.tanim);
  dugmeler([], [['Kapıyı aç', ac], ['Kapıyı açma', () => bitir('kov')]]);
}
async function ac() {
  const o = oturum; mod = 'mesgul'; $('eylem').innerHTML = ''; $('soz').lastElementChild.textContent = ''; $('soz').firstElementChild.textContent = '';
  kapiAcik = true; D.kamera('kapi'); D.kapiAc(true); Ses.kilit(); Ses.gicirti(); sesler();
  await bekle(1100); if (o !== oturum) return;
  mod = 'kapi'; secenekler(); yaz(misafir.ad + ', ' + misafir.rol.toLocaleLowerCase('tr-TR'), misafir.soz, misafir.ses);
}
function secenekler() {
  const b = (a) => (notlar[a] ? 'bitti' : '');
  dugmeler([
    ['Soru sor', sor, b('Dikkatini çeken')], ...Object.entries(BAK).map(([t, [ad, not]]) => [ad, () => incele(t), b(not)]), ['Eşyasına bak', esya, b('Eşya')],
  ], [['İçeri al', () => bitir('al')], ['Kapıyı kapat', () => bitir('kov')], ['Silahı doğrult', nisanAl, 'vur']]);
}
function not(baslik, metin) { if (!notlar[baslik]) Ses.kagit(); notlar[baslik] = metin; defter(); secenekler(); }
async function sor() {
  const m = misafir; D.kamera('kapi');
  await yaz(m.ad, m.soz, m.ses);
  if (misafir === m && mod === 'kapi' && !D.durum.silahHedef) not('Dikkatini çeken', m.tuhaf);
}
function incele(t) { D.kamera(t); yaz(BAK[t][1], misafir.isaret[t]); not(BAK[t][1], misafir.isaret[t]); }
function esya() { D.kamera('kapi'); yaz('Eşya', misafir.esya); not('Eşya', misafir.esya); }
function nisanAl() {
  D.kamera('kapi'); D.durum.silahHedef = 1; Ses.horoz(); yaz('Silah elinde', 'Nişan aldın. Tetiği çekecek misin?');
  dugmeler([], [['Ateş et', () => bitir('vur'), 'vur'], ['Silahı indir', () => { D.durum.silahHedef = 0; yaz('', ''); secenekler(); }]]);
}
async function bitir(ne) {
  if (mod !== 'kapi') return;
  const o = oturum; const m = misafir; const dur = () => o !== oturum;
  mod = 'mesgul'; $('eylem').innerHTML = ''; $('defter').innerHTML = ''; yaz('', '');
  const kapat = () => { kapiAcik = false; D.kapiAc(false); Ses.kapan(); sesler(); };
  const sonuc = Sim.karar(S, m.id, ne);
  if (ne !== 'vur') D.kamera(kapiAcik ? 'kapi' : 'delik');
  if (ne === 'al' && m.insan) {
    Ses.uzakAdim(3); await D.oynat('gir', 1.5); if (dur()) return;
    perde(true); await bekle(750); if (dur()) return;
    D.ziyaretci(null); D.evdekiler(S.evde); kapat(); await bekle(700); if (dur()) return; perde(false);
  } else if (ne === 'al') {
    Ses.gerilim(); D.durum.titre = 2; await bekle(650); if (dur()) return;
    Ses.ciglik(); D.durum.sarsinti = 1.4; await D.oynat('saldir', 0.62); if (dur()) return;
    perde(true); $('perde').style.transitionDuration = '0s'; await bekle(1300); if (dur()) return;
    D.ziyaretci(null); D.durum.korku = 0.7; kapat(); $('perde').style.transitionDuration = ''; perde(false);
  } else if (ne === 'kov') {
    if (kapiAcik) { kapat(); await bekle(500); if (dur()) return; D.ziyaretci(null); } else { await D.oynat('git', 1.6); if (dur()) return; D.ziyaretci(null); }
    Ses.uzakAdim(4); await bekle(900); if (dur()) return;
  } else {
    Ses.silahSesi(); Ses.dusus(); D.ates(); D.durum.titre = 0.5; await D.oynat('vuruldu', 0.9); if (dur()) return;
    await bekle(1100); if (dur()) return; D.durum.silahHedef = 0; await bekle(400); if (dur()) return; kapat(); await bekle(500); if (dur()) return; D.ziyaretci(null);
  }
  misafir = null; hud();
  if (S.son) { bildir(sonuc.metin); await bekle(2600); if (!dur()) bitis(); return; }
  serbest(); bildir(`${sonuc.baslik}. ${sonuc.metin}`, 6); gorev('Merdivenleri dinle.');
  await bekle(7000); if (!dur()) cal();
}

// ---------- Gündüz ----------
async function sabahOl() {
  const o = oturum; mod = 'mesgul'; perde(true); await bekle(900); if (o !== oturum) return;
  Sim.sabah(S); D.faz(true); D.faz(false); D.durum.fener = false; D.oyuncu.x = 2; D.oyuncu.z = -1.6; D.oyuncu.yaw = -1.1; D.oyuncu.pitch = 0; sesler(); serbest(); perde(false); gunGorev();
  bildir('Dışarıdaki sıcak her şeyi susturdu. Çıkmak ölüm demek.');
}
const gunGorev = () => gorev(`${S.arandi ? '' : 'Mutfak dolabını ara. '}${S.can < 3 && S.ilac ? 'Holdeki ecza dolabında yaranı sar. ' : ''}Hazır olunca kanepede uyu.`);
async function uyu() {
  const o = oturum; mod = 'mesgul'; perde(true); D.durum.tv = false; Ses.adim(); await bekle(1100); if (o !== oturum) return;
  if (Sim.gunuBitir(S)) { bitis(); perde(false); return; }
  D.oyuncu.x = 3.6; D.oyuncu.z = -2.95; D.oyuncu.yaw = 2.4; geceBasla(); perde(false);
  if (!S.erzak || !S.su) bildir('Aç ve susuz uyudun. Bir can kaybettin.', 6);
}

function etiket(id) {
  if (!id || mod !== 'serbest') return '';
  const gun = S.faz === 'gun';
  if (id === 'kapi') return caldi ? 'Dürbünden bak' : '';
  if (id === 'tv') return D.durum.tv ? 'Televizyonu kapat' : 'Televizyonu aç';
  if (id === 'yatak') return gun ? 'Gün batana kadar uyu' : '';
  if (id === 'dolap') return gun && !S.arandi ? 'Dolabı ara' : '';
  if (id === 'ecza') return S.can < 3 ? (S.ilac ? 'Yaranı sar (1 ilaç)' : 'İlacın kalmadı') : '';
  return `${Sim.kisi(id.slice(5)).ad} ile konuş`;
}
function kullan() {
  const id = D.yakin(); if (!etiket(id)) return;
  if (id === 'kapi') delik();
  else if (id === 'tv') {
    D.durum.tv = !D.durum.tv; Ses.tik(); sesler();
    if (D.durum.tv) bildir(S.faz === 'gun' ? `Spiker ziyaretçilerde görülebilecek bir işaret anlatıyor: “${KADRO.filter((k) => !S.gorulen.includes(k.id))[S.gun % Math.max(1, KADRO.length - S.gorulen.length)]?.tuhaf ?? 'Artık yayın yok.'}”` : 'Spiker kapıyı çalan herkese güvenmemenizi söylüyor.', 8);
  } else if (id === 'yatak') uyu();
  else if (id === 'dolap') { const b = Sim.ara(S); Ses.kagit(); bildir(`Dolabın arkasında ${b} buldun.`); hud(); gunGorev(); }
  else if (id === 'ecza') { if (Sim.sar(S)) { Ses.kagit(); bildir('Yaranı sardın. Kanama durdu.'); hud(); if (S.faz === 'gun') gunGorev(); } }
  else { const k = Sim.kisi(id.slice(5)); D.kamera('kisi', k.id); clearTimeout(kullan.z); kullan.z = setTimeout(() => { if (mod === 'serbest') D.kamera('serbest'); }, 3200); bildir(S.faz === 'gun' ? `${k.ad}: “Bizi içeri aldığın için sağ ol.”` : `${k.ad}: “Kapıyı açmadan iyi bak.”`); D.durum.konus = 1.5; for (let i = 0; i < 9; i++) setTimeout(() => Ses.hece(k.ses), i * 130); }
}

// ---------- Oyun ----------
function yeni() { oturum++; Ses.baslat(); caldi = false; kapiAcik = false; misafir = null; S = Sim.yeniOyun(); Object.assign(D.durum, { kapiHedef: 0, silahHedef: 0, hareket: null, korku: 0 }); D.ziyaretci(null); D.evdekiler([]); Object.assign(D.oyuncu, { x: 0, z: -0.4, yaw: 0, pitch: 0 }); perde(false); geceBasla(); }
function menu() {
  oturum++; caldi = false; S = null; D.faz(true); D.durum.tv = false; D.evdekiler([]); D.ziyaretci(null); D.kapiAc(false); D.kamera('menu');
  sayfa(`<h1>Gece Misafirleri</h1><p>Gündüzün sıcağı dışarı çıkmayı imkânsız kılıyor. Geceleri kapın çalınıyor. Bazı ziyaretçiler yardım istiyor, bazıları insan gibi görünmeyi öğrenmiş.</p><p>Beş gece boyunca kimi içeri alacağına sen karar ver. İşaretler kesin cevap vermez.</p><div class="dugmeler"><button class="dugme" id="basla">Geceyi bekle</button></div>${TUSLAR}`, { basla: yeni });
}
function bitis() {
  const [ad, metin] = SON[S.son];
  sayfa(`<h1>${ad}</h1><p>${metin}</p><p>İçeri aldığın insan: ${S.evde.length}. İçeri sızan ziyaretçi: ${S.sizan}. Durdurduğun ziyaretçi: ${S.durdurulan}. Kaybettiğin insan: ${S.kaybedilen}.</p><div class="dugmeler"><button class="dugme" id="yine">Yeniden başla</button><button class="dugme" id="don">Ana menü</button></div>`, { yine: yeni, don: menu }, true);
}
function duraklat() {
  if (mod !== 'serbest') return;
  sayfa(`<h1>Duraklatıldı</h1><div class="dugmeler"><button class="dugme" id="devam">Devam et</button><button class="dugme" id="don">Ana menü</button></div>${TUSLAR}`, { devam: serbest, don: menu });
}

// ---------- Girdi ----------
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  tus.add(e.code);
  if (mod !== 'serbest') return;
  if (e.code === 'KeyE') kullan();
  if (e.code === 'KeyF') { D.durum.fener = !D.durum.fener; Ses.tik(); }
  if (e.code === 'Escape' && !document.pointerLockElement && !kilitVardi) duraklat();
});
addEventListener('keyup', (e) => tus.delete(e.code));
addEventListener('blur', () => tus.clear());
let surukle = false;
canvas.addEventListener('pointerdown', () => { if (mod === 'serbest') { surukle = true; kilitle(); } });
addEventListener('pointerup', () => { surukle = false; });
addEventListener('pointermove', (e) => { if (mod === 'serbest' && (document.pointerLockElement || surukle)) D.bak(e.movementX, e.movementY); });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) kilitVardi = true; else if (kilitVardi) { kilitVardi = false; duraklat(); } });

// ---------- Başlangıç ----------
try {
  $('sayfa').innerHTML = '<div class="ic"><h1>Gece Misafirleri</h1><p id="yuk">Yükleniyor</p></div>';
  const olcu = await (await fetch('gorsel/olcu.json')).json();
  D = await dunyaKur(canvas, olcu, Object.fromEntries(KADRO.map((k) => [k.id, k])), (p) => { $('yuk').textContent = `Yükleniyor, %${Math.round(p * 100)}`; });
  menu();
  let son = performance.now(); let yurudu = 0;
  const kare = (t) => {
    const dt = Math.min(0.05, (t - son) / 1000); D.kaliteAyar((t - son) / 1000); son = t;
    if (mod === 'serbest') {
      const i = (tus.has('KeyW') || tus.has('ArrowUp')) - (tus.has('KeyS') || tus.has('ArrowDown')); const s = (tus.has('KeyD') || tus.has('ArrowRight')) - (tus.has('KeyA') || tus.has('ArrowLeft'));
      if ((i || s) && D.durum.kamera === 'kisi') D.kamera('serbest');
      if (D.yuru(i, s, tus.has('ShiftLeft') ? 3.4 : 2, dt) && t - yurudu > 200) { Ses.adim(); yurudu = t; }
      const e = etiket(D.yakin()); $('istem').hidden = !e; if (e && $('istem').dataset.e !== e) { $('istem').dataset.e = e; $('istem').innerHTML = `<kbd>E</kbd>${e}`; }
    }
    D.guncelle(dt, t / 1000); D.ciz(); requestAnimationFrame(kare);
  };
  requestAnimationFrame(kare);
  if (location.hash === '#test') window.TEST = { D, get S() { return S; }, get mod() { return mod; }, get caldi() { return caldi; }, get misafir() { return misafir; }, kullan };
} catch (e) {
  console.error(e); $('sayfa').innerHTML = '<div class="ic"><h1>Oyun açılmadı</h1><p>Tarayıcının 3D desteği kapalı olabilir. Oyunu OYUNU-AC.bat ile aç ve ekran kartı hızlandırmasının açık olduğunu kontrol et.</p></div>';
}
