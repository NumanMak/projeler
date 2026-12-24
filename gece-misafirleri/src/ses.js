// Bütün sesler WebAudio ile üretilir; ses dosyası yok.
let c; let ana; let yagmurG; let yagmurF; let ugultuG; let tvG; let oda;
let gur;

function gurultu(sn, kahve = false) {
  const b = c.createBuffer(1, c.sampleRate * sn, c.sampleRate); const d = b.getChannelData(0); let s = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kahve) { s = (s + 0.02 * w) / 1.02; d[i] = s * 3.5; } else d[i] = w; }
  return b;
}
const filtre = (tip, hz, q = 0.7) => { const f = c.createBiquadFilter(); f.type = tip; f.frequency.value = hz; f.Q.value = q; return f; };
const kazanc = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
const zincir = (...n) => { n.reduce((a, b) => { a.connect(b); return b; }); return n[0]; };

export function baslat() {
  if (c) { c.resume(); return; }
  try { c = new AudioContext(); } catch { return; }
  ana = kazanc(0.8);
  const komp = c.createDynamicsCompressor(); ana.connect(komp); komp.connect(c.destination);
  gur = gurultu(2);
  // oda yankısı
  oda = c.createConvolver(); const ir = c.createBuffer(2, c.sampleRate * 0.9, c.sampleRate);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 4; }
  oda.buffer = ir; const og = kazanc(0.35); oda.connect(og); og.connect(ana);
  const dongu = (buf) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
  yagmurF = filtre('lowpass', 700); yagmurG = kazanc(0);
  zincir(dongu(gurultu(4)), filtre('highpass', 250), yagmurF, yagmurG, ana);
  ugultuG = kazanc(0);
  const uf = filtre('bandpass', 180, 3); zincir(dongu(gurultu(5, true)), uf, ugultuG, ana);
  const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = kazanc(80); lfo.connect(lg); lg.connect(uf.frequency); lfo.start();
  for (const hz of [41, 41.4]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = hz; const g = kazanc(0.35); o.connect(g); g.connect(ugultuG); o.start(); }
  tvG = kazanc(0); zincir(dongu(gur), filtre('bandpass', 2600, 0.5), tvG, ana);
}

const ayar = (g, v, sn = 0.4) => { if (c) g.gain.setTargetAtTime(v, c.currentTime, sn); };
export function ortam({ gece, kapiAcik, tv }) {
  if (!c) return;
  ayar(yagmurG, kapiAcik ? 0.05 : 0.025); yagmurF.frequency.setTargetAtTime(kapiAcik ? 900 : 420, c.currentTime, 0.25);
  ayar(ugultuG, gece ? 0.42 : 0.14, 1.5); ayar(tvG, tv ? 0.018 : 0, 0.1);
}

function vur({ hz = 200, son = hz, sn = 0.2, vol = 0.5, tip = 'sine', t = 0, yanki = true }) {
  if (!c) return;
  const z = c.currentTime + t; const o = c.createOscillator(); const g = c.createGain(); o.type = tip;
  o.frequency.setValueAtTime(hz, z); o.frequency.exponentialRampToValueAtTime(Math.max(1, son), z + sn);
  g.gain.setValueAtTime(0.0001, z); g.gain.linearRampToValueAtTime(vol, z + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, z + sn);
  o.connect(g); g.connect(ana); if (yanki) g.connect(oda); o.start(z); o.stop(z + sn + 0.02);
}
function his({ hz = 1000, q = 1, sn = 0.1, vol = 0.4, tip = 'bandpass', t = 0, artis = 0.002, yanki = true }) {
  if (!c) return;
  const z = c.currentTime + t; const s = c.createBufferSource(); s.buffer = gur; const f = filtre(tip, hz, q); const g = c.createGain();
  g.gain.setValueAtTime(0.0001, z); g.gain.linearRampToValueAtTime(vol, z + artis); g.gain.exponentialRampToValueAtTime(0.0008, z + sn);
  zincir(s, f, g, ana); if (yanki) g.connect(oda); s.start(z, Math.random()); s.stop(z + sn + 0.02);
}

export function kapiTok(sert = 1) {
  const araliklar = sert > 1.3 ? [0, 0.16, 0.32, 0.48, 0.64] : [0, 0.34, 0.68];
  for (const t of araliklar) { vur({ hz: 135, son: 62, sn: 0.16, vol: 0.75 * sert, t }); his({ hz: 850, q: 1.2, sn: 0.05, vol: 0.45 * sert, t }); }
}
export function gicirti(uzun = 1.3) {
  if (!c) return;
  const z = c.currentTime; const o = c.createOscillator(); o.type = 'sawtooth'; const f = filtre('bandpass', 900, 7); const g = c.createGain();
  for (let i = 0; i < 14; i++) o.frequency.linearRampToValueAtTime(70 + Math.random() * 60 + i * 3, z + (i / 14) * uzun);
  g.gain.setValueAtTime(0.0001, z); g.gain.linearRampToValueAtTime(0.16, z + 0.15); g.gain.linearRampToValueAtTime(0.0001, z + uzun);
  zincir(o, f, g, ana); g.connect(oda); o.start(); o.stop(z + uzun);
}
export const kilit = () => { his({ hz: 3200, q: 4, sn: 0.04, vol: 0.5 }); his({ hz: 2100, q: 4, sn: 0.06, vol: 0.5, t: 0.09 }); };
export const kapan = () => { vur({ hz: 95, son: 45, sn: 0.3, vol: 0.9 }); his({ hz: 500, sn: 0.12, vol: 0.6 }); his({ hz: 2600, q: 4, sn: 0.05, vol: 0.4, t: 0.35 }); };
export const adim = () => { vur({ hz: 82, son: 48, sn: 0.09, vol: 0.2, yanki: false }); his({ hz: 420, sn: 0.05, vol: 0.09 }); if (Math.random() < 0.12) his({ hz: 1100, q: 14, sn: 0.22, vol: 0.12, artis: 0.05 }); };
export const uzakAdim = (n = 5) => { for (let i = 0; i < n; i++) { vur({ hz: 62, son: 38, sn: 0.16, vol: 0.4, t: i * 0.72 }); } };
export const tik = () => his({ hz: 2400, q: 3, sn: 0.025, vol: 0.16, yanki: false });
export const kagit = () => { his({ hz: 3800, q: 0.8, sn: 0.16, vol: 0.14, artis: 0.05, yanki: false }); his({ hz: 5200, q: 0.8, sn: 0.1, vol: 0.1, t: 0.13, artis: 0.03, yanki: false }); };
export const bip = () => vur({ hz: 2100, sn: 0.12, vol: 0.12, tip: 'square', yanki: false });
export const salter = () => { his({ hz: 1500, q: 2, sn: 0.06, vol: 0.8 }); vur({ hz: 120, son: 50, sn: 0.5, vol: 0.6 }); };
export const gumle = () => { vur({ hz: 70, son: 30, sn: 0.9, vol: 1 }); his({ hz: 300, sn: 0.3, vol: 0.7 }); };
export const gerilim = () => { for (const hz of [311, 329, 466]) vur({ hz, son: hz * 0.985, sn: 3.2, vol: 0.05, tip: 'sawtooth' }); };
export function ciglik() {
  if (!c) return;
  his({ hz: 2600, q: 0.6, sn: 1.3, vol: 1.1 }); his({ hz: 900, q: 1, sn: 1, vol: 0.9 }); vur({ hz: 55, son: 28, sn: 1.4, vol: 1 });
  for (const hz of [740, 787, 1108, 1174]) vur({ hz, son: hz * 1.5, sn: 1.1, vol: 0.22, tip: 'sawtooth' });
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
export const silahSesi = () => { his({ hz: 1800, q: 0.3, sn: 0.5, vol: 2.2, artis: 0.001 }); his({ hz: 300, q: 0.5, sn: 1.4, vol: 1.4, artis: 0.001 }); vur({ hz: 140, son: 28, sn: 0.5, vol: 1.6 }); his({ hz: 4200, q: 2, sn: 0.05, vol: 0.4, t: 0.35 }); };
export const horoz = () => { his({ hz: 2700, q: 5, sn: 0.04, vol: 0.6 }); his({ hz: 1700, q: 4, sn: 0.05, vol: 0.5, t: 0.12 }); };
export const dusus = () => { vur({ hz: 80, son: 34, sn: 0.35, vol: 0.9, t: 0.55 }); his({ hz: 380, sn: 0.2, vol: 0.5, t: 0.55 }); };
