// Bütün sesler WebAudio ile üretilir; ses dosyası yok.
let c; let ana; let yagmurG; let yagmurF; let ugultuG; let tvG; let oda;
let gur; let ortamG; let bosluk; let geceMi = false;

function gurultu(sn, kahve = false) {
  const b = c.createBuffer(1, c.sampleRate * sn, c.sampleRate); const d = b.getChannelData(0); let s = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kahve) { s = (s + 0.02 * w) / 1.02; d[i] = s * 3.5; } else d[i] = w; }
  return b;
}
const filtre = (tip, hz, q = 0.7) => { const f = c.createBiquadFilter(); f.type = tip; f.frequency.value = hz; f.Q.value = q; return f; };
const kazanc = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
const zincir = (...n) => { n.reduce((a, b) => { a.connect(b); return b; }); return n[0]; };

// ctx yalnızca ölçüm içindir (OfflineAudioContext)
export function baslat(ctx) {
  if (c) { c.resume(); return; }
  try { c = ctx || new AudioContext(); } catch { return; }
  ana = kazanc(0.8);
  // Fısıltı kısık, korkutma yüksek kalsın diye hafif sıkıştırma; en sonda tavan: ses hiçbir zaman patlamaz
  const komp = c.createDynamicsCompressor(); komp.threshold.value = -14; komp.knee.value = 12; komp.ratio.value = 5; komp.attack.value = 0.002; komp.release.value = 0.18;
  const tavan = c.createWaveShaper(); tavan.curve = egri(1.1, 0.92); zincir(ana, komp, tavan, c.destination);
  ortamG = kazanc(1); ortamG.connect(ana);
  gur = gurultu(2);
  // oda yankısı
  oda = c.createConvolver(); const ir = c.createBuffer(2, c.sampleRate * 0.9, c.sampleRate);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4; }
  oda.buffer = ir; const og = kazanc(0.35); oda.connect(og); og.connect(ana);
  // uzun ve karanlık yankı: dışarısı, boş koridor
  bosluk = c.createConvolver(); const ib = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate);
  for (let k = 0; k < 2; k++) { const d = ib.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length; y += (Math.random() * 2 - 1 - y) * (0.5 - 0.42 * u); d[i] = y * (1 - u) ** 3; } }
  bosluk.buffer = ib; const bg = kazanc(0.6); bosluk.connect(bg); bg.connect(ana);
  const dongu = (buf) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
  yagmurF = filtre('lowpass', 700); yagmurG = kazanc(0);
  zincir(dongu(gurultu(4)), filtre('highpass', 250), yagmurF, yagmurG, ortamG);
  ugultuG = kazanc(0);
  const uf = filtre('bandpass', 180, 3); zincir(dongu(gurultu(5, true)), uf, ugultuG, ortamG);
  const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = kazanc(80); lfo.connect(lg); lg.connect(uf.frequency); lfo.start();
  for (const hz of [41, 41.4]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz; const g = kazanc(0.35); o.connect(g); g.connect(ugultuG); o.start(); }
  tvG = kazanc(0); zincir(dongu(gur), filtre('bandpass', 2600, 0.5), tvG, ortamG);
  // gece uğultusunun altında birbirine sürtünen iki ses
  const sf = filtre('lowpass', 260, 2); const sg = kazanc(0.16); sf.connect(sg); sg.connect(ugultuG);
  for (const hz of [82.4, 87.3, 123.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(sf); o.start(); }
  const l2 = c.createOscillator(); l2.frequency.value = 0.045; const l2g = kazanc(130); l2.connect(l2g); l2g.connect(sf.frequency); l2.start();
  if (!ctx) geceSesleri();
}
const egri = (sert, tepe = 1) => { const e = new Float32Array(2049); for (let i = 0; i < e.length; i++) e[i] = (Math.tanh(((i / 1024) - 1) * sert) / Math.tanh(sert)) * tepe; return e; };
// Korkutmadan hemen önce her şey susar; sessizlik sesi büyütür
export function sus(sn = 1) {
  if (!c) return; const g = ortamG.gain; const z = c.currentTime;
  g.cancelScheduledValues(z); g.setTargetAtTime(0.04, z, 0.12); g.setTargetAtTime(1, z + sn, 0.5);
}
// Gece arada bir gelen sesler. Kimin yaratık olduğuyla ilgisi yoktur, ipucu vermez.
function geceSesleri() {
  setTimeout(() => {
    if (geceMi && !document.hidden && c.state === 'running') [inilti, tirnak, fisilti, evGicirti, tavanAdim, inilti][Math.floor(Math.random() * 6)]();
    geceSesleri();
  }, 12000 + Math.random() * 20000);
}

const ayar = (g, v, sn = 0.4) => { if (c) g.gain.setTargetAtTime(v, c.currentTime, sn); };
export function ortam({ gece, kapiAcik, tv }) {
  geceMi = !!gece; if (!c) return;
  ayar(yagmurG, kapiAcik ? 0.3 : gece ? 0.11 : 0.06); yagmurF.frequency.setTargetAtTime(kapiAcik ? 5200 : 620, c.currentTime, 0.25);
  ayar(ugultuG, gece ? 0.42 : 0.14, 1.5); ayar(tvG, tv ? 0.018 : 0, 0.1);
}

function cikis(g, yanki, pan = 0) { // yanki: true oda, 'uzak' boşluk
  let n = g; if (pan) { n = c.createStereoPanner(); n.pan.value = pan; g.connect(n); }
  n.connect(ana); if (yanki) n.connect(yanki === 'uzak' ? bosluk : oda);
}
function vur({ hz = 200, son = hz, sn = 0.2, vol = 0.5, tip = 'sine', t = 0, yanki = true, artis = 0.005, pan = 0 }) {
  if (!c) return;
  const z = c.currentTime + t; const o = c.createOscillator(); const g = c.createGain(); o.type = tip;
  o.frequency.setValueAtTime(hz, z); o.frequency.exponentialRampToValueAtTime(Math.max(1, son), z + sn);
  g.gain.setValueAtTime(0.0001, z); g.gain.linearRampToValueAtTime(vol, z + artis); g.gain.exponentialRampToValueAtTime(0.0008, z + sn);
  o.connect(g); cikis(g, yanki, pan); o.start(z); o.stop(z + sn + 0.02);
}
function his({ hz = 1000, q = 1, sn = 0.1, vol = 0.4, tip = 'bandpass', t = 0, artis = 0.002, yanki = true, pan = 0 }) {
  if (!c) return;
  const z = c.currentTime + t; const s = c.createBufferSource(); s.buffer = gur; s.loop = true; const f = filtre(tip, hz, q); const g = c.createGain();
  g.gain.setValueAtTime(0.0001, z); g.gain.linearRampToValueAtTime(vol, z + artis); g.gain.exponentialRampToValueAtTime(0.0008, z + sn);
  zincir(s, f, g); cikis(g, yanki, pan); s.start(z, Math.random()); s.stop(z + sn + 0.02);
}

export function kapiTok(sert = 1) {
  const araliklar = sert > 1.3 ? [0, 0.16, 0.32, 0.48, 0.64] : [0, 0.34, 0.68];
  araliklar.forEach((t, i) => { // yumruk, tahtanın gövdesi, sürgünün şıngırtısı
    const v = sert * (0.85 + i * 0.1);
    vur({ hz: 118, son: 44, sn: 0.26, vol: 0.95 * v, t }); vur({ hz: 236, son: 150, sn: 0.09, vol: 0.4 * v, t, tip: 'triangle' });
    his({ hz: 620, q: 1.2, sn: 0.06, vol: 0.6 * v, t }); his({ hz: 3400, q: 9, sn: 0.09, vol: 0.22 * v, t: t + 0.03 }); vur({ hz: 58, son: 34, sn: 0.5, vol: 0.4 * v, t, yanki: 'uzak' });
  });
}
export function gicirti(uzun = 1.3, vol = 1, yanki = 'uzak') { // menteşe takıla takıla döner: perde sıçrar, ses kesilip gelir
  if (!c) return;
  const z = c.currentTime; const o = c.createOscillator(); o.type = 'sawtooth'; const g = c.createGain(); const n = Math.ceil(uzun * 16); let hz = 90;
  g.gain.setValueAtTime(0.0001, z);
  for (let i = 0; i < n; i++) {
    const u = i / n; const t = z + u * uzun; hz = Math.max(60, Math.min(330, hz * (0.8 + Math.random() * 0.5) + 6)); o.frequency.setValueAtTime(hz, t); o.frequency.linearRampToValueAtTime(hz * 1.18, t + uzun / n);
    g.gain.linearRampToValueAtTime(vol * Math.sin(Math.PI * Math.min(1, u + 0.06)) * (Math.random() < 0.2 ? 0.1 : 0.55 + Math.random() * 0.45), t + 0.02);
  }
  g.gain.linearRampToValueAtTime(0.0001, z + uzun);
  for (const [f, q] of [[640, 9], [1240, 11], [2350, 13]]) { const b = filtre('bandpass', f, q); o.connect(b); b.connect(g); }
  cikis(g, yanki); o.start(); o.stop(z + uzun + 0.02);
}
export const kilit = () => { his({ hz: 3200, q: 4, sn: 0.04, vol: 0.5 }); his({ hz: 2100, q: 4, sn: 0.06, vol: 0.5, t: 0.09 }); };
export const kapan = () => { vur({ hz: 92, son: 36, sn: 0.5, vol: 1.2 }); his({ hz: 420, sn: 0.16, vol: 0.9 }); vur({ hz: 50, son: 30, sn: 0.9, vol: 0.5, yanki: 'uzak' }); his({ hz: 2600, q: 4, sn: 0.05, vol: 0.4, t: 0.35 }); };
export const adim = () => { vur({ hz: 82, son: 48, sn: 0.09, vol: 0.2, yanki: false }); his({ hz: 420, sn: 0.05, vol: 0.09 }); if (Math.random() < 0.12) his({ hz: 1100, q: 14, sn: 0.22, vol: 0.12, artis: 0.05 }); };
export const uzakAdim = (n = 5) => { for (let i = 0; i < n; i++) { const t = i * 0.72; vur({ hz: 66, son: 36, sn: 0.2, vol: 0.55, t, yanki: 'uzak' }); his({ hz: 300, sn: 0.07, vol: 0.16, t }); if (i % 2) his({ hz: 980, q: 14, sn: 0.3, vol: 0.2, artis: 0.08, t: t + 0.1 }); } };
export const tik = () => his({ hz: 2400, q: 3, sn: 0.025, vol: 0.16, yanki: false });
export const kagit = () => { his({ hz: 3800, q: 0.8, sn: 0.16, vol: 0.14, artis: 0.05, yanki: false }); his({ hz: 5200, q: 0.8, sn: 0.1, vol: 0.1, t: 0.13, artis: 0.03, yanki: false }); };
export const bip = () => vur({ hz: 2100, sn: 0.12, vol: 0.12, tip: 'square', yanki: false });
export const salter = () => { his({ hz: 1500, q: 2, sn: 0.06, vol: 0.8 }); vur({ hz: 120, son: 50, sn: 0.5, vol: 0.6 }); };
export const gumle = () => { vur({ hz: 78, son: 24, sn: 1.5, vol: 1.2, yanki: 'uzak' }); vur({ hz: 150, son: 50, sn: 0.3, vol: 0.7 }); his({ hz: 260, sn: 0.45, vol: 1 }); };
export const gerilim = () => { for (const [i, hz] of [311, 329, 349, 466, 493].entries()) vur({ hz, son: hz * (i % 2 ? 1.04 : 0.96), sn: 4.2, vol: 0.036, tip: 'sawtooth', artis: 1.3, yanki: 'uzak', pan: (i - 2) * 0.4 }); vur({ hz: 55, son: 41, sn: 4.5, vol: 0.22, artis: 1.6 }); };
// Ani korkutma: gümleme + cızırtı + sürtünen yaylılar + boğuk çığlık. Her seferinde biraz farklı.
export function zipla(guc = 1) {
  if (!c) return; const k = 0.88 + Math.random() * 0.24;
  vur({ hz: 105, son: 24, sn: 1.7, vol: 1.3 * guc, yanki: 'uzak' }); vur({ hz: 210, son: 60, sn: 0.25, vol: 0.9 * guc, tip: 'triangle' });
  his({ tip: 'highpass', hz: 1800, sn: 0.55, vol: 0.75 * guc }); his({ hz: 700, q: 0.6, sn: 0.9, vol: 0.9 * guc });
  [523, 554, 587, 1109, 1175, 1661, 1760].forEach((hz, i) => vur({ hz: hz * k, son: hz * k * (i % 2 ? 1.12 : 0.9), sn: 1.5, vol: 0.17 * guc, tip: 'sawtooth', yanki: 'uzak', pan: (i % 3 - 1) * 0.6 }));
  bagir({ hz: 260 * k, son: 620 * k, sn: 0.75, vol: 0.8 * guc, titrek: 0.45, kirli: 5 });
}
export function ciglik() {
  if (!c) return; zipla(1.15);
  bagir({ hz: 480, son: 1150, sn: 0.5, vol: 0.9, titrek: 0.25, kirli: 7 }); bagir({ hz: 1150, son: 380, sn: 1.1, vol: 0.9, titrek: 0.4, kirli: 7, t: 0.42 }); bagir({ hz: 95, son: 55, sn: 1.5, vol: 1, titrek: 0.6, kirli: 9 });
}
// Konuşma mırıltısı: her hece kişinin sesine göre ayarlanmış kısa bir ünlü
export function hece(taban, bozuk = false) {
  if (!c) return;
  const z = c.currentTime; const o = c.createOscillator(); o.type = 'sawtooth'; const p = taban * (0.92 + Math.random() * 0.2);
  o.frequency.setValueAtTime(p, z); o.frequency.linearRampToValueAtTime(p * (bozuk ? 0.7 : 0.94), z + 0.1);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, z); g.gain.linearRampToValueAtTime(0.2, z + 0.02); g.gain.linearRampToValueAtTime(0.0001, z + 0.11);
  const [f1, f2] = [[700, 1200], [400, 2000], [450, 900], [320, 2300]][Math.floor(Math.random() * 4)];
  for (const f of [f1, f2]) { const b = filtre('bandpass', f, 6); o.connect(b); b.connect(g); }
  g.connect(ana); g.connect(oda); o.start(); o.stop(z + 0.13);
}
// Kalp sesi; durdurma fonksiyonu döner. her(vurus) çizim için çağrılır.
export function kalp({ bpm, bozuk }, her) {
  let dur = false; let n = 0;
  const at = () => {
    if (dur) return;
    vur({ hz: 62, son: 40, sn: 0.14, vol: 0.95, yanki: false }); vur({ hz: 74, son: 46, sn: 0.1, vol: 0.6, t: 0.24, yanki: false }); her?.();
    if (bozuk && bpm > 50 && n % 3 === 1) { vur({ hz: 58, son: 36, sn: 0.14, vol: 0.9, t: 0.42, yanki: false }); setTimeout(() => !dur && her?.(), 420); }
    let ara = 60000 / bpm; if (bozuk && bpm > 50) ara *= [0.55, 1.9, 0.8, 1.4][n % 4]; n++;
    setTimeout(at, ara);
  };
  at();
  return () => { dur = true; };
}

// ---------- Tuz ve maşa ----------
export const savur = () => his({ hz: 900, q: 0.8, sn: 0.22, vol: 0.35, artis: 0.07 });
export const tuzSes = () => { his({ hz: 6200, q: 0.8, sn: 0.3, vol: 0.5, artis: 0.03 }); for (let i = 0; i < 9; i++) his({ hz: 7000 + Math.random() * 2500, q: 9, sn: 0.03, vol: 0.25, t: 0.12 + Math.random() * 0.5 }); };
export const cizirti = (sn = 2) => { his({ hz: 5200, q: 0.5, sn, vol: 0.55, artis: 0.08 }); for (let i = 0; i < 26; i++) his({ hz: 2500 + Math.random() * 4500, q: 7, sn: 0.03, vol: 0.4, t: Math.random() * sn * 0.8 }); };
export const darbe = () => { vur({ hz: 170, son: 48, sn: 0.22, vol: 1 }); his({ hz: 1400, q: 1, sn: 0.07, vol: 0.8 }); for (const hz of [1870, 2630, 4120]) vur({ hz, son: hz * 0.995, sn: 0.7, vol: 0.09 }); };
// Boğazdan gelen ses: testere dişi + ünlü süzgeçleri. Yaratıkta iki ses üst üste biner.
function bagir({ hz, son, sn, vol, titrek = 0, t = 0, kirli = 0, yanki = true }) { // kirli: boğazı yırtılıyormuş gibi bozulma
  if (!c) return;
  const z = c.currentTime + t; const o = c.createOscillator(); o.type = 'sawtooth'; const g = c.createGain();
  for (let i = 0; i <= 16; i++) { const u = i / 16; o.frequency.linearRampToValueAtTime(Math.max(30, (hz + (son - hz) * u) * (1 + (Math.random() - 0.5) * titrek)), z + u * sn); }
  g.gain.setValueAtTime(0.0001, z); g.gain.linearRampToValueAtTime(vol, z + 0.04); g.gain.setValueAtTime(vol, z + sn * 0.6); g.gain.linearRampToValueAtTime(0.0001, z + sn);
  let on = g; if (kirli) { const w = c.createWaveShaper(); w.curve = egri(kirli, 0.5); w.connect(g); on = w; }
  for (const [f, q] of [[850, 4], [1500, 5], [2900, 6]]) { const b = filtre('bandpass', f, q); o.connect(b); b.connect(on); }
  cikis(g, yanki); o.start(z); o.stop(z + sn + 0.02);
}
export const yaratikBagir = (taban) => {
  bagir({ hz: taban * 2.2, son: taban * 7, sn: 0.5, vol: 0.9, titrek: 0.25, kirli: 6 }); bagir({ hz: taban * 7, son: taban * 1.3, sn: 1.6, vol: 1, titrek: 0.4, t: 0.42, kirli: 7, yanki: 'uzak' });
  bagir({ hz: taban * 0.6, son: taban * 0.32, sn: 2.1, vol: 1.1, titrek: 0.6, kirli: 9 }); his({ hz: 2100, q: 0.7, sn: 1.7, vol: 0.5, artis: 0.2 }); vur({ hz: 60, son: 28, sn: 1.6, vol: 0.8 });
};
export const insanBagir = (taban) => bagir({ hz: taban * 2.1, son: taban * 1.2, sn: 0.42, vol: 0.75, titrek: 0.04 });
export const kacis = () => { for (let i = 0; i < 12; i++) { vur({ hz: 95, son: 50, sn: 0.07, vol: 0.5 * (1 - i / 14), t: i * 0.105 }); his({ hz: 700, sn: 0.04, vol: 0.2 * (1 - i / 14), t: i * 0.105 }); } };

// ---------- Gece sahneleri ----------
export const solu = (hizli = false) => { const a = hizli ? 0.45 : 1.1; his({ hz: 900, q: 0.8, sn: a, vol: 0.17, artis: a * 0.5, yanki: false }); his({ hz: 560, q: 0.8, sn: a * 1.2, vol: 0.2, artis: a * 0.3, t: a * 1.15, yanki: false }); };
export const nabizTek = () => { vur({ hz: 60, son: 38, sn: 0.14, vol: 0.8, yanki: false }); vur({ hz: 72, son: 44, sn: 0.1, vol: 0.5, t: 0.2, yanki: false }); };
export const camVur = () => { vur({ hz: 210, son: 120, sn: 0.16, vol: 0.8 }); his({ hz: 1900, q: 3, sn: 0.12, vol: 0.5 }); for (const hz of [940, 1330]) vur({ hz, son: hz * 0.98, sn: 0.25, vol: 0.08 }); };
export const camCatla = () => { for (let i = 0; i < 16; i++) vur({ hz: 2600 + Math.random() * 4200, son: 2200, sn: 0.05 + Math.random() * 0.12, vol: 0.12, t: Math.random() * 0.35 }); his({ hz: 6000, q: 1, sn: 0.2, vol: 0.5 }); };
export const kol = () => { for (let i = 0; i < 6; i++) { his({ hz: 2600 + Math.random() * 900, q: 7, sn: 0.04, vol: 0.45, t: i * 0.11 + Math.random() * 0.03 }); vur({ hz: 420, son: 300, sn: 0.03, vol: 0.12, t: i * 0.11 }); } };
export const gulus = (taban) => { for (let i = 0; i < 7; i++) bagir({ hz: taban * (1.35 - i * 0.1), son: taban * (0.85 - i * 0.05), sn: 0.2 + i * 0.03, vol: 0.55, titrek: 0.25, kirli: 4, t: i * (0.2 + i * 0.025), yanki: 'uzak' }); };

// ---------- Tekinsiz sesler ----------
export function fisilti(n = 9) { // anlaşılmayan bir şey söylüyor, bir kulağından ötekine
  const yon = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < n; i++) { const t = i * 0.17 + Math.random() * 0.06; const pan = yon * (0.9 - (1.6 * i) / n); const v = 0.26 + Math.random() * 0.16; his({ hz: [1100, 1700, 2300, 850][Math.floor(Math.random() * 4)], q: 3.5, sn: 0.16, vol: v, artis: 0.05, t, pan }); if (Math.random() < 0.5) his({ hz: 5600, q: 1.5, sn: 0.12, vol: v * 0.6, artis: 0.04, t: t + 0.06, pan }); }
}
export function inilti() { const hz = 130 + Math.random() * 90; const pan = Math.random() * 1.6 - 0.8; vur({ hz, son: hz * 1.7, sn: 2.4, vol: 0.1, tip: 'triangle', artis: 1.2, yanki: 'uzak', pan }); vur({ hz: hz * 1.72, son: hz * 0.8, sn: 3.4, vol: 0.12, tip: 'triangle', artis: 0.8, t: 1.5, yanki: 'uzak', pan }); bagir({ hz: hz * 1.5, son: hz * 0.7, sn: 2.8, vol: 0.09, titrek: 0.08, t: 1.3, yanki: 'uzak' }); }
export function tirnak() { // tahtada yavaş yavaş çekilen tırnak
  const pan = Math.random() < 0.5 ? -0.7 : 0.7;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 22; i++) his({ hz: 2900 - i * 60 + Math.random() * 500, q: 5, sn: 0.035, vol: 0.6 + 0.5 * Math.sin((i / 22) * Math.PI), t: k * 0.95 + i * (0.026 - k * 0.003) + Math.random() * 0.006, pan });
}
export const evGicirti = () => gicirti(1.1 + Math.random(), 0.4);
export const tavanAdim = () => { for (let i = 0; i < 4; i++) { vur({ hz: 84, son: 46, sn: 0.2, vol: 0.32, t: i * 0.85 + (i === 3 ? 0.9 : 0), yanki: 'uzak' }); his({ hz: 240, sn: 0.09, vol: 0.12, t: i * 0.85 + (i === 3 ? 0.9 : 0) }); } };
