// Tüm sesler WebAudio ile kodla üretilir; dosya yok.
let ctx, master, drone;

const gurultu = (sn) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * sn, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

export function baslat() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(ctx.destination);

  const f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 140;
  drone = ctx.createGain(); drone.gain.value = 0.1;
  for (const hz of [55, 55.7]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz;
    o.connect(f); o.start();
  }
  f.connect(drone); drone.connect(master);

  const n = ctx.createBufferSource(); n.buffer = gurultu(2); n.loop = true;
  const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 400; nf.Q.value = 0.6;
  const ng = ctx.createGain(); ng.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
  const lg = ctx.createGain(); lg.gain.value = 0.04;
  lfo.connect(lg); lg.connect(ng.gain); lfo.start();
  n.connect(nf); nf.connect(ng); ng.connect(master); n.start();
}

export function faz(gece) {
  if (drone) drone.gain.setTargetAtTime(gece ? 0.16 : 0.06, ctx.currentTime, 0.5);
}

function ton(tip, f0, f1, sn, vol) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = tip;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + sn);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + sn);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + sn);
}

function patlama(sn, vol, hz) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource(); s.buffer = gurultu(sn);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + sn);
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

export const blip = () => ton('sine', 660, 520, 0.08, 0.15);
export const tok = () => { for (let i = 0; i < 3; i++) setTimeout(() => ton('sine', 110, 60, 0.18, 0.7), i * 280); };
export const kapi = () => ton('sawtooth', 200, 80, 0.6, 0.25);
export const statik = () => patlama(0.6, 0.25, 6000);
export const gicirti = () => { ton('sawtooth', 90, 40, 1.2, 0.35); patlama(0.5, 0.2, 800); };
export const scare = () => { patlama(0.9, 0.9, 9000); ton('sawtooth', 800, 2400, 0.8, 0.5); ton('square', 120, 60, 0.9, 0.5); };
