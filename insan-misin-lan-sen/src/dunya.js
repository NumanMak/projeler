// 3D ev: geometri, ışık, hareket, son işlem. Oyun kurallarını bilmez.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { HAREKET, canlandir, parcacik } from './hareket.js';

const H = 2.7;
const KAL = 0.14;
const R = 0.28;
const GOZ = 1.62;

// Evdekilerin durduğu yerler. Hepsi bir mobilyanın arkasında (görseller diz üstünden kesik).
const YER = [
  { x: -4.35, z: -4.55 }, { x: -2.85, z: -4.55 }, // oturma odası, kanepe arkası
  { x: 2.75, z: -4.55 }, { x: 4.25, z: -4.55 }, // misafir odası, divan arkası
  { x: -4.2, z: 3.72 }, // mutfak, masa arkası
];

export async function dunyaKur(canvas, olcu, ilerleme = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 80);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  // ---------- Dokular ----------
  const yukleyici = new THREE.TextureLoader();
  const adlar = ['duvarkagidi', 'parke', 'siva', 'fayans', 'ceviz', 'kumas', 'kilim', 'beton', 'disari', 'spiker'];
  const dosyalar = [...adlar.map((a) => [a, `gorsel/${a}.jpg`]), ...Object.keys(olcu).map((k) => (k.includes('-') ? k : 'kisi-' + k)).map((k) => [k, `gorsel/${k}.webp`])];
  const doku = {};
  let biten = 0;
  await Promise.all(dosyalar.map(async ([ad, yol]) => {
    const t = await yukleyici.loadAsync(yol);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (!ad.includes('-') && ad !== 'disari' && ad !== 'spiker') t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    doku[ad] = t;
    ilerleme(++biten / dosyalar.length);
  }));

  const M = (ad, renk = 0xffffff, rough = 0.85, bump = 1.2) => new THREE.MeshStandardMaterial({ map: doku[ad], bumpMap: doku[ad], bumpScale: bump, color: renk, roughness: rough });
  const D = (renk, rough = 0.7, metal = 0) => new THREE.MeshStandardMaterial({ color: renk, roughness: rough, metalness: metal });
  const mat = {
    kagit: M('duvarkagidi', 0xb9b39a, 0.95, 0.6), siva: M('siva', 0xc2b89c, 0.95, 1.5), tavan: M('siva', 0x8f8a7c, 1, 1),
    parke: M('parke', 0xb09a86, 0.55, 2), fayans: M('fayans', 0xb5b5a8, 0.4, 1), ceviz: M('ceviz', 0xb08a70, 0.5, 1),
    kapi: M('ceviz', 0x7d5a44, 0.55, 1.5), kanepe: M('kumas', 0xa07f55, 1, 2), divan: M('kumas', 0x5f7058, 1, 2),
    kilim: M('kilim', 0xb0a090, 1, 2), beton: M('beton', 0x8a8d90, 0.6, 3), beyaz: D(0x9a968a, 0.6), perde: M('kumas', 0x8a4a3a, 1, 2),
    metal: D(0x8a8a86, 0.35, 0.8), pirinc: D(0xa8803a, 0.35, 0.9), siyah: D(0x111111, 0.4), carsaf: M('kumas', 0xcfc6b4, 1, 1.5), ortu: M('kilim', 0x9a8c88, 1, 1.5),
  };

  // ---------- Geometri yardımcıları ----------
  const ev = new THREE.Group();
  scene.add(ev);
  const engel = [];
  const ekle = (mesh, golge = true) => { mesh.castShadow = golge; mesh.receiveShadow = true; ev.add(mesh); return mesh; };

  // Doku ölçeği metreye göre; böylece duvarlarda desen gerilmez.
  function dunyaUV(geo, w, h, d, x, y, z, olcek) {
    const uv = geo.attributes.uv;
    const boy = [[d, h, z, y], [d, h, z, y], [w, d, x, z], [w, d, x, z], [w, h, x, y], [w, h, x, y]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const n = f * 4 + i;
      const [a, b, oa, ob] = boy[f];
      uv.setXY(n, (uv.getX(n) * a + oa - a / 2 + 20) / olcek, (uv.getY(n) * b + ob - b / 2 + 20) / olcek);
    }
  }
  function kutu(w, h, d, x, y, z, m, { carp = false, olcek = 1.2, golge = true } = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    dunyaUV(g, w, h, d, x, y, z, olcek);
    const k = ekle(new THREE.Mesh(g, m), golge);
    k.position.set(x, y, z);
    if (carp) engel.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
    return k;
  }
  function yumusak(w, h, d, x, y, z, m, r = 0.06) {
    const k = ekle(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m));
    k.position.set(x, y, z);
    return k;
  }
  function silindir(r1, r2, h, x, y, z, m, n = 16) {
    const k = ekle(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m));
    k.position.set(x, y, z);
    return k;
  }

  // eksen 'x': duvar x boyunca uzanır, sabit z = c. matA eksi yüze, matB artı yüze bakar.
  function duvar(eksen, c, a, b, matA, matB, bosluk = []) {
    const parca = (s, e, y0, y1) => {
      if (e - s < 0.01 || y1 - y0 < 0.01) return;
      const m = (s + e) / 2;
      const u = e - s;
      const mats = eksen === 'x' ? [matB, matB, matB, matB, matB, matA] : [matB, matA, matB, matB, matB, matB];
      if (eksen === 'x') kutu(u, y1 - y0, KAL, m, (y0 + y1) / 2, c, mats, { carp: y0 < 1 });
      else kutu(KAL, y1 - y0, u, c, (y0 + y1) / 2, m, mats, { carp: y0 < 1 });
      if (y0 === 0) { // süpürgelik
        if (eksen === 'x') kutu(u, 0.13, KAL + 0.04, m, 0.065, c, mat.ceviz);
        else kutu(KAL + 0.04, 0.13, u, c, 0.065, m, mat.ceviz);
      }
    };
    let son = a;
    for (const o of [...bosluk].sort((p, q) => p.a - q.a)) {
      parca(son, o.a, 0, H);
      parca(o.a, o.b, 0, o.y0);
      parca(o.a, o.b, o.y1, H);
      // çerçeve
      const g = 0.07;
      const c1 = (s, y, bs, by) => (eksen === 'x' ? kutu(bs, by, KAL + 0.08, s, y, c, mat.ceviz) : kutu(KAL + 0.08, by, bs, c, y, s, mat.ceviz));
      c1(o.a + g / 2, (o.y0 + o.y1) / 2, g, o.y1 - o.y0);
      c1(o.b - g / 2, (o.y0 + o.y1) / 2, g, o.y1 - o.y0);
      c1((o.a + o.b) / 2, o.y1 - g / 2, o.b - o.a, g);
      if (o.y0 > 0) {
        c1((o.a + o.b) / 2, o.y0 + g / 2, o.b - o.a, g);
        c1((o.a + o.b) / 2, (o.y0 + o.y1) / 2, 0.045, o.y1 - o.y0);
        c1((o.a + o.b) / 2, o.y0 + (o.y1 - o.y0) * 0.62, o.b - o.a, 0.045);
      }
      son = o.b;
    }
    parca(son, b, 0, H);
  }

  // ---------- Ev ----------
  const kp = (a, b) => ({ a, b, y0: 0, y1: 2.12 });
  const pn = (a, b) => ({ a, b, y0: 0.95, y1: 2.1 });
  duvar('x', -5, -6, -1, mat.beton, mat.kagit, [pn(-4.4, -2.8)]);
  duvar('x', -5, -1, 1, mat.beton, mat.kagit, [kp(-0.52, 0.52)]);
  duvar('x', -5, 1, 6, mat.beton, mat.siva, [pn(2.7, 4.3)]);
  duvar('x', 5, -6, -1, mat.siva, mat.beton);
  duvar('x', 5, -1, 1, mat.kagit, mat.beton);
  duvar('x', 5, 1, 6, mat.kagit, mat.beton);
  duvar('z', -6, -5, 0.5, mat.beton, mat.kagit);
  duvar('z', -6, 0.5, 5, mat.beton, mat.siva, [pn(1.6, 3)]);
  duvar('z', 6, -5, 0.5, mat.siva, mat.beton);
  duvar('z', 6, 0.5, 5, mat.kagit, mat.beton, [pn(2, 3.4)]);
  duvar('z', -1, -5, 0.5, mat.kagit, mat.kagit, [kp(-1.75, -0.75)]);
  duvar('z', -1, 0.5, 5, mat.siva, mat.kagit, [kp(1.75, 2.75)]);
  duvar('z', 1, -5, 0.5, mat.kagit, mat.siva, [kp(-1.75, -0.75)]);
  duvar('z', 1, 0.5, 5, mat.kagit, mat.kagit, [kp(1.75, 2.75)]);
  duvar('x', 0.5, -6, -1, mat.kagit, mat.siva);
  duvar('x', 0.5, 1, 6, mat.siva, mat.kagit);
  kutu(5, 0.1, 5.5, -3.5, -0.05, -2.25, mat.parke, { olcek: 1.6 });
  kutu(5, 0.1, 4.5, -3.5, -0.05, 2.75, mat.fayans, { olcek: 1.6 });
  kutu(7, 0.1, 10, 2.5, -0.05, 0, mat.parke, { olcek: 1.6 });
  kutu(12.2, 0.1, 10.2, 0, H + 0.05, 0, mat.tavan, { olcek: 2.5 });

  // Ön kapı: panelli, zincirli
  const kapi = new THREE.Group();
  kapi.position.set(-0.45, 0, -5);
  ev.add(kapi);
  {
    const p = (w, h, d, x, y, z, m) => { const g = new THREE.BoxGeometry(w, h, d); dunyaUV(g, w, h, d, x, y, z, 1); const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; kapi.add(k); return k; };
    p(0.9, 2.05, 0.045, 0.45, 1.03, 0, mat.kapi);
    for (const [y, h] of [[0.5, 0.7], [1.45, 0.85]]) for (const x of [0.25, 0.65]) for (const s of [-1, 1]) {
      p(0.3, h, 0.02, x, y, s * 0.026, mat.kapi); p(0.2, h - 0.12, 0.02, x, y, s * 0.036, mat.kapi);
    }
    for (const s of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), mat.pirinc); t.position.set(0.82, 1, s * 0.08); kapi.add(t);
      p(0.05, 0.2, 0.012, 0.82, 1, s * 0.03, mat.pirinc);
    }
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 12), mat.pirinc); d.rotation.x = Math.PI / 2; d.position.set(0.45, 1.55, 0); kapi.add(d);
  }
  kutu(0.8, 0.02, 0.5, 0, 0.012, -4.6, mat.ortu, { golge: false });

  // Dışarısı
  kutu(4, 0.12, 2.6, 0, -0.07, -6.35, mat.beton, { olcek: 1.5 });
  for (const x of [-1.7, 1.7]) kutu(0.12, 2.6, 0.12, x, 1.25, -7.5, mat.ceviz);
  kutu(4.2, 0.08, 2.9, 0, 2.58, -6.45, mat.ceviz);
  const disMat = new THREE.MeshBasicMaterial({ map: doku.disari, fog: false });
  const arka = [];
  const manzara = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), disMat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); arka.push(m); };
  manzara(34, 19, 0, 1.6, -20, 0);
  manzara(34, 19, -20, 1.6, 0, Math.PI / 2);
  manzara(34, 19, 20, 1.6, 0, -Math.PI / 2);
  const cam = new THREE.MeshStandardMaterial({ color: 0x8899aa, transparent: true, opacity: 0.12, roughness: 0.05 });
  for (const [x, z, r, w] of [[-3.6, -5, 0, 1.6], [3.5, -5, 0, 1.6], [-6, 2.3, 1, 1.4], [6, 2.7, 1, 1.4]]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.15), cam); c.position.set(x, 1.52, z); if (r) c.rotation.y = Math.PI / 2; scene.add(c);
  }
  // Yatak odası camındaki çatlak
  const catlak = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.strokeStyle = '#e8f2ff'; g.lineCap = 'round';
    for (let i = 0; i < 17; i++) {
      let a = (i / 17) * 6.28 + Math.random() * 0.25; let x = 256; let y = 256; const son = 130 + Math.random() * 120;
      for (let u = 0; u < son; u += 22) { g.lineWidth = Math.max(0.6, 3 * (1 - u / son)); g.beginPath(); g.moveTo(x, y); a += (Math.random() - 0.5) * 0.4; x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y); g.stroke(); }
    }
    for (const ry of [28, 62, 104]) { g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 17; i++) { const a = (i / 17) * 6.28; const k = ry * (0.85 + Math.random() * 0.3); if (Math.random() < 0.25) g.moveTo(256 + Math.cos(a) * k, 256 + Math.sin(a) * k); else g.lineTo(256 + Math.cos(a) * k, 256 + Math.sin(a) * k); } g.stroke(); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, color: 0x9fb2c8 }));
    m.position.set(5.99, 1.52, 2.95); m.rotation.y = -Math.PI / 2; scene.add(m); return m;
  })();
  // Perdeler: dalgalı yüzey
  function perde(x, z, yan, ic) {
    const g = new THREE.PlaneGeometry(0.5, 1.75, 40, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 55) * 0.035);
    g.computeVertexNormals();
    const m = mat.perde.clone(); m.side = THREE.DoubleSide;
    const k = ekle(new THREE.Mesh(g, m));
    k.position.set(x + (yan ? ic * 0.14 : 0), 1.4, z + (yan ? 0 : ic * 0.14));
    if (yan) k.rotation.y = Math.PI / 2;
  }
  perde(-4.6, -5, false, 1); perde(-2.6, -5, false, 1); perde(2.5, -5, false, 1); perde(4.5, -5, false, 1);
  perde(-6, 1.45, true, 1); perde(-6, 3.15, true, 1); perde(6, 1.85, true, -1); perde(6, 3.55, true, -1);
  for (const [x, z, y] of [[-3.6, -4.85, 0], [3.5, -4.85, 0], [-5.85, 2.3, 1], [5.85, 2.7, 1]]) {
    const c = silindir(0.014, 0.014, 2.6, x, 2.3, z, mat.pirinc, 8); if (y) c.rotation.x = Math.PI / 2; else c.rotation.z = Math.PI / 2;
  }

  // ---------- Mobilya ----------
  function kanepe(x, z, w, m) {
    yumusak(w, 0.3, 0.8, x, 0.27, z, m); yumusak(w, 0.62, 0.22, x, 0.62, z - 0.32, m, 0.09);
    for (const s of [-1, 1]) yumusak(0.2, 0.5, 0.82, x + s * (w / 2 - 0.02), 0.38, z, m, 0.08);
    const n = Math.round(w / 0.75);
    for (let i = 0; i < n; i++) {
      const c = yumusak((w - 0.25) / n - 0.02, 0.15, 0.6, x - w / 2 + 0.125 + ((w - 0.25) / n) * (i + 0.5), 0.48, z + 0.07, m, 0.06); c.rotation.z = (i % 2 - 0.5) * 0.02;
      const y = yumusak((w - 0.25) / n - 0.04, 0.4, 0.14, x - w / 2 + 0.125 + ((w - 0.25) / n) * (i + 0.5), 0.72, z - 0.17, m, 0.06); y.rotation.x = -0.14;
    }
    engel.push([x - w / 2 - 0.1, x + w / 2 + 0.1, -5, z + 0.42]);
  }
  kanepe(-3.6, -3.85, 2.6, mat.kanepe);
  kanepe(3.5, -3.85, 2.6, mat.divan);
  const dolap = (w, h, d, x, z, cek = 3) => {
    kutu(w, h, d, x, h / 2, z, mat.ceviz, { carp: true }); kutu(w + 0.05, 0.035, d + 0.05, x, h + 0.015, z, mat.ceviz);
    return cek;
  };
  dolap(0.75, 0.95, 0.9, -1.72, -4.4); dolap(0.75, 0.95, 0.9, -5.55, -4.4);
  dolap(0.75, 0.95, 0.9, 1.72, -4.4); dolap(0.75, 0.95, 0.9, 5.4, -4.4);
  // Lambaderler
  const abajur = (x, z, y) => {
    silindir(0.09, 0.11, 0.03, x, y + 0.015, z, mat.pirinc); silindir(0.015, 0.015, 0.28, x, y + 0.16, z, mat.pirinc, 8);
    const m = new THREE.MeshStandardMaterial({ map: doku.kumas, color: 0xd8b07a, emissive: 0xffa040, emissiveMap: doku.kumas, emissiveIntensity: 1.2, side: THREE.DoubleSide });
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.22, 20, 1, true), m); g.position.set(x, y + 0.38, z); ev.add(g);
    return m;
  };
  const abajurlar = [abajur(-1.72, -4.4, 0.97), abajur(5.4, -4.4, 0.97)];
  // Sehpa ve halılar
  kutu(1.1, 0.04, 0.6, -3.6, 0.42, -2.3, mat.ceviz, { carp: true });
  for (const a of [-1, 1]) for (const b of [-1, 1]) kutu(0.05, 0.4, 0.05, -3.6 + a * 0.5, 0.2, -2.3 + b * 0.25, mat.ceviz);
  silindir(0.035, 0.028, 0.08, -3.4, 0.48, -2.2, D(0x7a2a18, 0.2)); silindir(0.06, 0.05, 0.012, -3.4, 0.445, -2.2, mat.beyaz);
  silindir(0.07, 0.06, 0.03, -3.85, 0.455, -2.4, D(0x3a4a44, 0.3));
  const hali = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, 0.015, d); const k = ekle(new THREE.Mesh(g, mat.kilim), false); k.position.set(x, 0.008, z); };
  hali(3, 1.9, -3.6, -2.3); hali(2.6, 1.7, 3.5, -2.4); hali(1, 3.4, 0, -0.4); hali(1.8, 1.4, 2.9, 1.6);
  // TV
  dolap(1.2, 0.55, 0.45, -3.6, 0.13);
  yumusak(0.82, 0.62, 0.42, -3.6, 0.9, 0.17, mat.ceviz, 0.03); kutu(0.6, 0.48, 0.02, -3.68, 0.9, -0.05, mat.siyah);
  const tvMat = new THREE.MeshBasicMaterial({ map: doku.spiker, color: 0x000000 });
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.42), tvMat); tv.position.set(-3.68, 0.9, -0.063); tv.rotation.y = Math.PI; ev.add(tv);
  for (const y of [1.02, 0.94]) { const d = silindir(0.022, 0.022, 0.02, -3.28, y, -0.05, mat.metal, 12); d.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) { const a = silindir(0.004, 0.004, 0.55, -3.6 + s * 0.13, 1.45, 0.17, mat.metal, 6); a.rotation.z = -s * 0.5; }
  // Mutfak
  kutu(3.2, 0.86, 0.6, -4.35, 0.43, 4.62, mat.beyaz, { carp: true }); kutu(3.24, 0.04, 0.64, -4.35, 0.88, 4.6, mat.beton, { olcek: 1 });
  for (let i = 0; i < 5; i++) { kutu(0.58, 0.72, 0.02, -5.63 + i * 0.64, 0.45, 4.31, mat.beyaz); kutu(0.12, 0.015, 0.02, -5.63 + i * 0.64, 0.74, 4.29, mat.metal); }
  kutu(2.4, 0.6, 0.32, -4.7, 1.85, 4.77, mat.beyaz); for (let i = 0; i < 4; i++) kutu(0.56, 0.54, 0.02, -5.6 + i * 0.6, 1.85, 4.6, mat.beyaz);
  yumusak(0.68, 1.75, 0.65, -2.35, 0.88, 4.55, D(0x8f9286, 0.35), 0.05); kutu(0.03, 0.4, 0.04, -2.62, 1.2, 4.2, mat.metal); engel.push([-2.75, -1.95, 4.2, 5]);
  silindir(0.13, 0.12, 0.17, -4.9, 0.99, 4.6, D(0x9a3a2a, 0.3)); silindir(0.1, 0.11, 0.13, -3.6, 0.97, 4.6, mat.metal);
  const masaOrtu = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.74, 0.95, 3, 0.03), mat.carsaf); masaOrtu.position.set(-4.2, 0.4, 2.85); ekle(masaOrtu); engel.push([-5.1, -3.3, 2.3, 5]);
  dolap(0.7, 0.8, 0.8, -2.95, 3.65);
  silindir(0.09, 0.05, 0.06, -4.45, 0.8, 2.75, mat.beyaz); silindir(0.035, 0.035, 0.22, -3.9, 0.88, 2.9, D(0x2a4030, 0.15));
  // Yatak odası
  kutu(1.5, 0.3, 2.1, 4.9, 0.2, 3.75, mat.ceviz, { carp: true }); yumusak(1.44, 0.24, 2.02, 4.9, 0.44, 3.75, mat.carsaf, 0.08);
  yumusak(1.52, 0.1, 1.35, 4.9, 0.55, 3.35, mat.ortu, 0.05); kutu(1.6, 1.1, 0.07, 4.9, 0.55, 4.84, mat.ceviz);
  for (const x of [4.55, 5.25]) { const y = yumusak(0.6, 0.15, 0.38, x, 0.62, 4.5, mat.carsaf, 0.07); y.rotation.x = -0.2; }
  dolap(0.45, 0.55, 0.4, 3.85, 4.65); abajurlar.push(abajur(3.85, 4.65, 0.57));
  dolap(1.3, 2.1, 0.6, 2.3, 4.6); kutu(0.02, 1.9, 0.02, 2.3, 1.05, 4.29, mat.siyah);
  dolap(1, 0.8, 0.45, 3.6, 0.85);
  const ayna = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.85), new THREE.MeshStandardMaterial({ color: 0x59636a, metalness: 1, roughness: 0.12 })); ayna.position.set(3.6, 1.6, 0.6); ev.add(ayna);
  for (const [w, h, x, y] of [[0.7, 0.05, 3.6, 2.05], [0.7, 0.05, 3.6, 1.15]]) kutu(w, h, 0.05, x, y, 0.6, mat.ceviz);
  for (const x of [3.28, 3.92]) kutu(0.05, 0.95, 0.05, x, 1.6, 0.6, mat.ceviz);
  // Koridor: portmanto, sigorta kutusu, çerçeveler
  kutu(0.05, 0.12, 1, 0.9, 1.7, -3.3, mat.ceviz); for (let i = 0; i < 4; i++) silindir(0.012, 0.012, 0.1, 0.84, 1.7, -3.7 + i * 0.27, mat.pirinc, 8).rotation.z = Math.PI / 2;
  yumusak(0.16, 0.85, 0.36, 0.83, 1.25, -3.43, D(0x2a2c2a, 1), 0.07);
  kutu(0.4, 0.52, 0.1, 0, 1.5, 4.88, D(0x55584f, 0.5, 0.4)); const sigortaIsik = kutu(0.035, 0.035, 0.02, 0.12, 1.66, 4.82, new THREE.MeshBasicMaterial({ color: 0x30ff50 }));
  for (let i = 0; i < 4; i++) kutu(0.05, 0.11, 0.03, -0.12 + i * 0.08, 1.48, 4.82, mat.siyah);
  const cerceve = (x, y, z, ry, foto) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.03), mat.ceviz); g.add(c);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), new THREE.MeshStandardMaterial({ map: foto, color: 0xffe8c0, emissive: 0x554838, emissiveMap: foto, roughness: 0.4 })); f.position.z = 0.017; g.add(f); ev.add(g);
  };
  cerceve(-0.915, 1.6, 0.4, Math.PI / 2, doku.disari); cerceve(0.915, 1.6, 0.6, -Math.PI / 2, doku.disari); cerceve(-5.9, 1.65, -2, Math.PI / 2, doku.disari); cerceve(5.9, 1.65, -2, -Math.PI / 2, doku.disari);

  // ---------- Işık ----------
  const ortam = new THREE.HemisphereLight(0x8fa0b8, 0x2a2018, 0.1);
  scene.add(ortam);
  const ampuller = [];
  function ampul(x, z, guc) {
    const l = new THREE.PointLight(0xffd0a0, guc, 9, 1.9);
    l.position.set(x, 2.28, z);
    l.castShadow = true;
    l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.002; l.shadow.normalBias = 0.03; l.shadow.radius = 4; l.shadow.camera.near = 0.1; l.shadow.camera.far = 9;
    l.shadow.autoUpdate = false; l.shadow.needsUpdate = true;
    scene.add(l);
    const kablo = silindir(0.006, 0.006, 0.36, x, 2.54, z, mat.siyah, 6); kablo.castShadow = false;
    const m = new THREE.MeshBasicMaterial({ color: 0xffd090 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), m); b.position.set(x, 2.33, z); scene.add(b);
    ampuller.push({ l, m, guc, faz: Math.random() * 9 });
  }
  ampul(0, -2.6, 5); ampul(-3.4, -2.2, 8); ampul(3.4, -2.2, 7); ampul(-3.2, 2.2, 8); ampul(3.6, 2.4, 5);
  const veranda = new THREE.SpotLight(0xffc890, 0, 7, 0.95, 0.7, 1.6);
  veranda.position.set(0.25, 2.5, -5.25); veranda.target.position.set(0, 0.9, -6);
  scene.add(veranda, veranda.target);
  const tvIsik = new THREE.PointLight(0x86a8ff, 0, 4.5, 1.8); tvIsik.position.set(-3.68, 0.95, -0.5); scene.add(tvIsik);
  const gunler = [[-3.6, -3], [3.5, -3], [-4.9, 2.3], [4.9, 2.7], [0, -2.6]].map(([x, z]) => { const l = new THREE.PointLight(0xa9bfd6, 0, 7, 1.5); l.position.set(x, 2, z); scene.add(l); return l; });
  const fener = new THREE.SpotLight(0xfff0d8, 0, 18, 0.42, 0.6, 0.9);
  fener.position.set(0.18, -0.16, 0); fener.target.position.set(0, -0.05, -3); camera.add(fener, fener.target);
  scene.fog = new THREE.FogExp2(0x05070b, 0.035);

  // ---------- Yağmur ve nefes ----------
  const YN = 700;
  const yp = new Float32Array(YN * 6);
  const yh = new Float32Array(YN);
  for (let i = 0; i < YN; i++) {
    const x = (Math.random() - 0.5) * 16; const z = -7.8 - Math.random() * 7; const y = Math.random() * 6;
    yp.set([x, y, z, x + 0.015, y + 0.22, z], i * 6); yh[i] = 8 + Math.random() * 3;
  }
  const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.BufferAttribute(yp, 3));
  const yagmur = new THREE.LineSegments(yg, new THREE.LineBasicMaterial({ color: 0x9fb4cc, transparent: true, opacity: 0.22 }));
  yagmur.frustumCulled = false; scene.add(yagmur);
  const dumanDoku = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const buhar = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dumanDoku, transparent: true, opacity: 0, depthWrite: false, color: 0xcdd6e0 })); s.userData.t = 9; scene.add(s); return s; });
  let buharSira = 0;

  // ---------- Kişiler ----------
  const boyOlcek = 1.22 / 1000; // piksel -> metre
  function pozGeo(o) {
    const w = o.w * boyOlcek; const h = o.h * boyOlcek;
    const g = new THREE.PlaneGeometry(w, h, 8, 36); g.translate((0.5 - o.yx) * w, h / 2, 0); return g;
  }
  function pozKoy(k, poz) { // görseli değiştirir; o poz çizilmemişse eldekiyle devam eder
    const { id } = k.userData; const ad = `${poz}-${id}`;
    if (k.userData.poz === poz || !doku[ad]) return;
    k.userData.poz = poz; k.geometry.dispose(); k.geometry = pozGeo(olcu[poz === 'kisi' ? id : ad]); k.material.map = doku[ad];
  }
  function kisiMesh(id) {
    const g = pozGeo(olcu[id]); const h = olcu[id].h * boyOlcek;
    const m = new THREE.MeshStandardMaterial({ map: doku['kisi-' + id], alphaTest: 0.5, roughness: 0.9, color: new THREE.Color(2.5, 2.5, 2.5), side: THREE.DoubleSide });
    const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = false;
    k.userData = { id, h, faz: Math.random() * 9, poz: 'kisi', u: canlandir(m, h), yer: null, an: null };
    return k;
  }
  const dik = 0.56; // görselin alt kenarının yerden yüksekliği
  const evdekiler = [];
  let ziyaretci = null;
  const sahnedekiler = new Map(); // gece sahnelerindeki geçici kişiler
  // Görseller diz üstünden kesik: bacaklar, görselin en alt şeridi uzatılarak yapılır
  function bacakYap(k, x) {
    const o = olcu[k.userData.id]; const w = o.w * boyOlcek; const g = new THREE.PlaneGeometry(0.16, 0.64); const uv = g.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, o.yx + (x + (uv.getX(i) - 0.5) * 0.12) / w, 0.012 + uv.getY(i) * 0.05);
    const b = new THREE.Mesh(g, k.material); b.position.set(x, -0.3, -0.01); k.add(b); return b;
  }
  const siluet = kisiMesh('kenan'); siluet.material = new THREE.MeshBasicMaterial({ map: doku['kisi-kenan'], alphaTest: 0.5, color: 0x030405, side: THREE.DoubleSide }); siluet.visible = false; scene.add(siluet);
  for (const x of [-0.09, 0.09]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.62), new THREE.MeshBasicMaterial({ color: 0x030405, side: THREE.DoubleSide })); b.position.set(x, -0.22, 0); siluet.add(b); }
  // Tek elle savrulan maşa: kameraya bağlı, yalnızca vururken görünür
  const masa = new THREE.Group(); masa.visible = false; camera.add(masa);
  {
    const demir = new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 0.5, metalness: 0.7, emissive: 0x0c0a09 });
    const parca = (r1, r2, b, y, m = demir) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, b, 10), m); x.position.y = y; masa.add(x); return x; };
    parca(0.013, 0.013, 0.16, 0.08, new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 })); parca(0.008, 0.009, 0.62, 0.46);
    const kizgin = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.75, 0.12) });
    parca(0.004, 0.0085, 0.15, 0.84, kizgin); const kanca = parca(0.003, 0.007, 0.09, 0.79, kizgin); kanca.position.x = 0.035; kanca.rotation.z = -1.1;
  }
  const tuzlar = parcacik(scene, 260, new THREE.Color(1.5, 1.5, 1.45), 0.014);
  const korlar = parcacik(scene, 320, new THREE.Color(5, 1.5, 0.25), 0.016);
  const bul = (id) => sahnedekiler.get(id) || (ziyaretci?.userData.id === id ? ziyaretci : evdekiler.find((k) => k.userData.id === id));
  const patlak = new THREE.PointLight(0xcfe0ff, 0, 5, 1.6); patlak.position.set(0.45, 1.05, -3.95); scene.add(patlak); // kapıdaki yüze alttan vuran şimşek
  const golgeYenile = () => ampuller.forEach((a) => { a.l.shadow.needsUpdate = true; });

  // ---------- Son işlem ----------
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const son = new THREE.ShaderMaterial({
    uniforms: { t: { value: rt.texture }, sure: { value: 0 }, poz: { value: 1 }, delik: { value: 0 }, oran: { value: 1 }, kir: { value: 0 }, korku: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float sure,poz,delik,oran,kir,korku;
      float r(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+sure*3.7)*43758.5453); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec2 c=v-.5; float m=1.; vec2 uv=v;
        if(delik>.5){ vec2 q=c*vec2(oran,1.)*2.35; float d=length(q); m=smoothstep(1.,.93,d); uv=.5+c*(.55+.6*d*d); }
        vec2 k=c*dot(c,c)*(.006+korku*.03);
        vec3 a=vec3(texture2D(t,uv+k).r,texture2D(t,uv).g,texture2D(t,uv-k).b);
        vec3 b=textureLod(t,uv,3.).rgb*.3+textureLod(t,uv,4.5).rgb*.35+textureLod(t,uv,6.).rgb*.35;
        vec3 x=a+max(b-.08,0.)*.2;
        x*=poz; x=aces(x);
        float l=dot(x,vec3(.3,.59,.11));
        x=mix(vec3(l),x,.86-korku*.4);
        x+=vec3(-.0012,.0,.0022)*(1.-l);
        x=pow(x,vec3(1./2.2));
        x*=1.-dot(c,c)*(1.1+korku);
        x+=(r(v*vec2(913.,517.))-.5)*(.05+kir*.12);
        gl_FragColor=vec4(x*m,1.);
      }`,
    depthTest: false, depthWrite: false,
  });
  const sonSahne = new THREE.Scene(); const sonKam = new THREE.Camera();
  const dortgen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), son); dortgen.frustumCulled = false; sonSahne.add(dortgen);

  let kalite = 1; let yavas = 0; // kare hızı düşerse çözünürlük kademeli iner
  function boyutla() {
    const p = Math.min(devicePixelRatio, 1.5) * kalite;
    const w = Math.max(320, innerWidth); const h = Math.max(240, innerHeight);
    renderer.setPixelRatio(p); renderer.setSize(w, h, false);
    rt.setSize(Math.floor(w * p), Math.floor(h * p));
    camera.aspect = w / h; son.uniforms.oran.value = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', boyutla);
  boyutla();

  // ---------- Durum ----------
  const oyuncu = { x: 0, z: 1.2, yaw: 0, pitch: 0 };
  const d = { gece: false, elektrik: true, fener: false, tv: false, kapi: 0, kapiHedef: 0, kamera: 'serbest', gec: 0, nefes: false, konus: 0, titre: 0, sarsinti: 0, adim: 0, kapiIsik: true, masaT: 9, korku: 0, uyku: false, simsek: 0, flas: 0, zum: 0, kapiHiz: 3.2, zor: 0, zorHiz: 0, aralik: 0, aralikHedef: 0 };
  const isikDurum = () => { const g = d.gece && d.elektrik; sigortaIsik.material.color.setHex(d.elektrik ? 0x30ff50 : 0xff2010); abajurlar.forEach((m) => { m.emissiveIntensity = g ? 1.1 : 0; }); };

  function faz(gece) {
    d.gece = gece;
    gunler.forEach((l, i) => { l.intensity = gece ? 0 : i === 4 ? 2.5 : 9; });
    disMat.color.setScalar(gece ? 0.7 : 13);
    if (!gece) disMat.color.multiply(new THREE.Color(0.95, 1, 1.05));
    scene.fog.color.setHex(gece ? 0x05070b : 0x39424a);
    scene.fog.density = gece ? 0.035 : 0.02;
    scene.background = scene.fog.color;
    ortam.intensity = gece ? 0.55 : 2.4;
    son.uniforms.poz.value = gece ? 1.15 : 1;
    isikDurum();
  }

  const noktalar = [
    { id: 'kapi', x: 0, y: 1.3, z: -5, r: 2 }, { id: 'tv', x: -3.68, y: 0.9, z: 0, r: 2.1 },
    { id: 'yatak', x: 4.9, y: 0.6, z: 3.6, r: 2.2 }, { id: 'sigorta', x: 0, y: 1.5, z: 4.88, r: 1.6 }, { id: 'ayna', x: 3.6, y: 1.6, z: 0.6, r: 1.8 },
  ];
  const oda = (x, z) => (Math.abs(x) < 1 ? 0 : Math.sign(x) * (z < 0.5 ? 1 : 2));
  const v3 = new THREE.Vector3(); const yon = new THREE.Vector3();
  function yakin() {
    camera.getWorldDirection(yon);
    let en = null; let puan = 0.86;
    const hepsi = [...noktalar, ...evdekiler.map((k) => ({ id: 'kisi:' + k.userData.id, x: k.position.x, y: 1.4, z: k.position.z, r: 3.6 }))];
    for (const n of hepsi) {
      if (Math.hypot(n.x - oyuncu.x, n.z - oyuncu.z) > n.r) continue;
      if (oda(n.x, n.z) !== oda(oyuncu.x, oyuncu.z)) continue; // duvarın arkasından etkileşim yok
      v3.set(n.x, n.y, n.z).sub(camera.position).normalize();
      const p = v3.dot(yon);
      if (p > puan) { puan = p; en = n.id; }
    }
    return en;
  }
  const carpar = (x, z) => engel.some((e) => x > e[0] - R && x < e[1] + R && z > e[2] - R && z < e[3] + R) || z < -4.6;
  function yuru(ileri, sag, hiz, dt) {
    const u = Math.hypot(ileri, sag); if (!u) return false;
    const f = (ileri / u) * hiz * dt; const s = (sag / u) * hiz * dt;
    const dx = -Math.sin(oyuncu.yaw) * f + Math.cos(oyuncu.yaw) * s; const dz = -Math.cos(oyuncu.yaw) * f - Math.sin(oyuncu.yaw) * s;
    const ox = oyuncu.x; const oz = oyuncu.z;
    if (!carpar(oyuncu.x + dx, oyuncu.z)) oyuncu.x += dx;
    if (!carpar(oyuncu.x, oyuncu.z + dz)) oyuncu.z += dz;
    const yol = Math.hypot(oyuncu.x - ox, oyuncu.z - oz);
    const once = Math.floor(d.adim / 0.75); d.adim += yol;
    return Math.floor(d.adim / 0.75) !== once;
  }

  const poz = new THREE.Vector3(0, GOZ, 1.2); let yaw = 0; let pitch = 0; let fov = 70;
  const aci = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  function guncelle(dt, t) {
    // kamera
    let hp = [oyuncu.x, GOZ + Math.sin(d.adim * 8.4) * 0.018, oyuncu.z, oyuncu.yaw, oyuncu.pitch, innerWidth < innerHeight ? 84 : 70]; let hiz = 1;
    if (d.kamera === 'kapi') { hp = [0.1, 1.55 + Math.sin(t * 1.3) * 0.004, -3.75, 0.05 + Math.sin(t * 0.4) * 0.006, -0.05, innerWidth < innerHeight ? 60 : 44]; hiz = Math.min(1, dt * 5); } else if (d.kamera === 'delik') { hp = [0, 1.5, -4.93, 0, -0.06, 88]; hiz = 1; } else if (d.kamera === 'kisi' && d.hedef) { const h = d.hedef.position; const yy = 1.45 - GOZ; const u = Math.hypot(h.x - oyuncu.x, h.z - oyuncu.z); hp = [oyuncu.x, GOZ, oyuncu.z, Math.atan2(oyuncu.x - h.x, oyuncu.z - h.z), Math.atan2(yy, u), 40]; hiz = Math.min(1, dt * 5); } else if (d.kamera === 'sahne') { hp = [d.kare[0], d.kare[1] + Math.sin(t * 1.4) * 0.006, d.kare[2], d.kare[3] + Math.sin(t * 0.5) * 0.008, d.kare[4] + Math.sin(t * 1.4) * 0.006, d.kare[5]]; hiz = Math.min(1, dt * d.kareHiz); } else if (d.gec > 0) { hiz = Math.min(1, dt * 7); d.gec -= dt; }
    poz.lerp(v3.set(hp[0], hp[1], hp[2]), hiz); yaw = aci(yaw, hp[3], hiz); pitch += (hp[4] - pitch) * hiz; fov += (hp[5] - fov) * hiz;
    d.sarsinti = Math.max(0, d.sarsinti - dt * 1.6); const sr = d.sarsinti * 0.05;
    camera.position.copy(poz); camera.rotation.set(pitch + (Math.random() - 0.5) * sr, yaw + (Math.random() - 0.5) * sr, 0);
    d.zum = Math.max(0, d.zum - dt * 1.5); const gf = fov * (1 - 0.24 * d.zum * d.zum); // korkutma anında görüş daralır
    if (Math.abs(camera.fov - gf) > 0.01) { camera.fov = gf; camera.updateProjectionMatrix(); }
    son.uniforms.delik.value = d.kamera === 'delik' ? 1 : 0;
    // ışıklar
    d.titre = Math.max(0, d.titre - dt);
    for (const a of ampuller) {
      const uy = d.uyku ? [5, 0, 0, 4.5, 0][ampuller.indexOf(a)] : 1; // uyurken yalnız koridorla mutfağın ışığı sızar
      const n = Math.sin(t * 7 + a.faz) * 0.02 + Math.sin(t * 23 + a.faz * 2) * 0.015;
      const boz = d.titre > 0 ? (Math.random() < 0.5 ? 0.12 : 0.9) : 1;
      const g = d.gece && d.elektrik ? (1 + n) * boz * uy : 0;
      a.l.intensity = a.guc * g; a.m.color.setRGB(0.05 + 3 * g, 0.045 + 2 * g, 0.04 + 1.1 * g);
    }
    veranda.intensity = d.gece ? (d.elektrik ? 6 * (d.titre > 0 ? Math.random() : 1) : 2) : 6;
    d.flas = Math.max(0, d.flas - dt * 1.7); patlak.intensity = d.flas * d.flas * 5;
    if (d.uyku) { d.simsek = Math.max(0, d.simsek - dt * 2.2); const p = d.simsek * (0.55 + 0.45 * Math.sin(t * 55)); gunler[3].intensity = 2.2 + p * 20; disMat.color.setScalar(1.7 + p * 9); }
    fener.intensity = d.fener ? 9 : 0;
    if (d.tv && d.elektrik) { tvMat.color.setScalar(0.9 + Math.random() * 0.25); tvIsik.intensity = 1.6 + Math.random() * 0.6; } else { tvMat.color.setScalar(0); tvIsik.intensity = 0; }
    // kapı
    const eski = d.kapi; d.kapi += (d.kapiHedef - d.kapi) * Math.min(1, dt * d.kapiHiz); // zorlama: yay gibi sarsılır, aralık varsa o kadar içeri açılır
    d.zorHiz += (-d.zor * 420 - d.zorHiz * 17) * dt; d.zor += d.zorHiz * dt; d.aralik += (d.aralikHedef - d.aralik) * Math.min(1, dt * 14);
    kapi.rotation.y = -d.kapi * 1.62 - d.aralik - Math.max(-0.004, d.zor) * 0.55; kapi.position.z = -5 + d.zor * 0.12; kapi.rotation.z = d.zor * 0.05;
    if (Math.abs(eski - d.kapi) > 0.0008) ampuller[0].l.shadow.needsUpdate = true;
    // yağmur
    if (yagmur.visible) {
      for (let i = 0; i < YN; i++) { const o = i * 6; let y = yp[o + 1] - yh[i] * dt; if (y < -0.2) y = 5.5; yp[o + 1] = y; yp[o + 4] = y + 0.22; }
      yg.attributes.position.needsUpdate = true;
    }
    // kişiler hep sana döner
    for (const k of [...evdekiler, ziyaretci, siluet, ...sahnedekiler.values()]) {
      if (!k || !k.visible) continue;
      const q = k.userData; const { u } = q; const yer = q.yer || k.position;
      const ry = Math.atan2(camera.position.x - yer.x, camera.position.z - yer.z);
      k.rotation.y = ry; k.rotation.z = Math.sin(t * 0.6 + q.faz) * 0.006;
      if (!q.yer) continue;
      let p = {};
      if (q.an) {
        q.an.t += dt; const { tur, ev: evde } = q.an; p = tur.f(Math.min(q.an.t, tur.sure), evde);
        if (q.an.t >= tur.sure && !tur.kal) { q.an = null; p = {}; }
        if (evde) { const geri = Math.min(0, p.ileri || 0); p.ileri = Math.max(-0.03, p.ileri || 0); p.yan = (p.yan || 0) - geri * 0.35; p.egil = Math.min(0.1, p.egil || 0); } // arkası duvar: geri değil yana savrulur
        pozKoy(k, p.poz && p.poz !== 'kisi' ? p.poz : q.taban?.poz || 'kisi');
      } else if (d.konus > 0 && (k === ziyaretci || k === d.hedef)) p = { kafa: Math.sin(t * 5.3) * 0.022 + Math.sin(t * 8.1) * 0.012, egil: -0.03 + Math.sin(t * 3.7) * 0.02 }; // konuşurken başı oynar
      if (q.taban) p = { ...p, karart: Math.max(p.karart || 0, q.taban.karart) };
      if (q.yol) { // sahnede yürüyüş
        const dx = q.yol[0] - yer.x; const dz = q.yol[1] - yer.z; const u = Math.hypot(dx, dz); const a = Math.min(u, q.yol[2] * dt);
        if (u < 0.01) q.yol = null; else { yer.x += (dx / u) * a; yer.z += (dz / u) * a; q.gezi = (q.gezi || 0) + a * 4.4; p = { ...p, adim: q.gezi, dikey: (p.dikey || 0) - Math.abs(Math.sin(q.gezi)) * 0.03, kafa: (p.kafa || 0) + Math.sin(q.gezi) * 0.04 }; }
      }
      const yan = p.yan || 0; const ileri = p.ileri || 0;
      k.position.set(yer.x + Math.sin(ry) * ileri + Math.cos(ry) * yan, yer.y + (p.dikey || 0), yer.z + Math.cos(ry) * ileri - Math.sin(ry) * yan);
      k.scale.x = p.genis || 1;
      u.uSure.value = t; u.uEgil.value = p.egil || 0; u.uKafa.value = (p.kafa || 0) + Math.sin(t * 0.43 + q.faz) * 0.012; u.uTitre.value = p.titre || 0;
      u.uYan.value = p.yanma || 0; u.uCoz.value = p.coz || 0; u.uKarart.value = p.karart || 0;
      q.bacak?.forEach((b, i) => { b.visible = !(p.yanma && p.karart); b.position.y = -0.3 + (p.adim ? Math.max(0, Math.sin(p.adim + i * Math.PI)) * 0.07 : 0); });
      if (p.yanma > 0.05 && (p.coz || 0) < 0.9) { // duman ve kor
        const yer2 = () => [k.position.x + (Math.random() - 0.5) * 0.4, k.position.y + q.h * (0.45 + Math.random() * 0.5), k.position.z + 0.04];
        q.is = (q.is || 0) + dt * (p.coz ? 150 : 45);
        while (q.is > 1) { q.is--; const y = yer2(); korlar.at(...y, (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.9, (Math.random() - 0.3) * 0.5, 0.5 + Math.random() * 1.1); }
        q.du = (q.du || 0) - dt;
        if (q.du < 0) { q.du = 0.09; const b = buhar[buharSira++ % buhar.length]; b.userData = { t: 0, o: yer2(), v: (Math.random() - 0.5) * 0.3, yuk: 0.45, on: 0.05, boy: 0.22 }; b.material.color.setHex(0x5a5550); }
      }
    }
    tuzlar.guncelle(dt, 5, 1.2); korlar.guncelle(dt, -0.6, 1.5);
    // maşa savuruşu
    d.masaT += dt; masa.visible = d.masaT < 0.75;
    if (masa.visible) { const a = d.masaT; const kur = Math.min(1, a / 0.16); const v = Math.max(0, Math.min(1, (a - 0.16) / 0.14)); const cek = Math.max(0, (a - 0.45) / 0.3); masa.position.set(0.34 - v * 0.2, -0.42 + kur * 0.1 - cek * 0.5, -0.5 - v * 0.18); masa.rotation.set(0.55 * kur - v * v * 1.75, 0, -0.45 * kur + v * 0.75); }
    d.korku = Math.max(0, d.korku - dt * 1.1); son.uniforms.korku.value = d.korku;
    // nefes buharı: konuşurken sık, susarken seyrek
    d.konus = Math.max(0, d.konus - dt);
    if (ziyaretci && d.nefes && !(ziyaretci.userData.an?.tur.kal)) {
      ziyaretci.userData.buhar = (ziyaretci.userData.buhar ?? 0.5) - dt;
      if (ziyaretci.userData.buhar < 0) {
        ziyaretci.userData.buhar = d.konus > 0 ? 0.32 : 2.6;
        for (let i = 0; i < (d.konus > 0 ? 2 : 4); i++) { const b = buhar[buharSira++ % buhar.length]; b.userData.t = -i * 0.1; b.userData.o = [ziyaretci.position.x + (Math.random() - 0.5) * 0.04, dik + ziyaretci.userData.h * 0.865, ziyaretci.position.z + 0.06]; b.userData.v = (Math.random() - 0.5) * 0.12; b.userData.yuk = 0.1; b.userData.on = 0.16; b.userData.boy = 0.07; b.material.color.setHex(0xcdd6e0); }
      }
    }
    for (const b of buhar) {
      const u = b.userData; if (u.t > 2) { b.material.opacity = 0; continue; }
      u.t += dt; const q = Math.max(0, u.t);
      b.position.set(u.o[0] + u.v * q, u.o[1] + q * u.yuk, u.o[2] + q * u.on); b.scale.setScalar(u.boy + q * 0.2);
      b.material.opacity = u.t < 0 ? 0 : 0.42 * Math.min(1, q * 6) * Math.max(0, 1 - q / 2) ** 1.5;
    }
    son.uniforms.sure.value = t % 100;
  }
  function kaliteAyar(dt) {
    yavas = dt > 0.028 && dt < 0.2 ? yavas + 1 : Math.max(0, yavas - 2);
    if (yavas > 90 && kalite > 0.5) { kalite -= 0.15; yavas = 0; boyutla(); }
  }
  function ciz() {
    renderer.setRenderTarget(rt); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(sonSahne, sonKam);
  }

  faz(false);
  return { kaliteAyar,
    oyuncu, durum: d, faz, guncelle, ciz, yakin, yuru, boyutla,
    bak(dx, dy) { oyuncu.yaw -= dx * 0.0021; oyuncu.pitch = Math.max(-1.3, Math.min(1.3, oyuncu.pitch - dy * 0.0021)); },
    elektrik(a) { d.elektrik = a; isikDurum(); },
    kamera(k, id) { d.hedef = id ? evdekiler.find((e) => e.userData.id === id) : null; if (d.kamera !== 'serbest' && k === 'serbest') { d.gec = 0.8; } d.kamera = k; },
    kapiAc(a, hiz = 3.2) { d.kapiHedef = a ? 1 : 0; d.kapiHiz = hiz; },
    evdekiler(idler) {
      evdekiler.splice(0).forEach((k) => { scene.remove(k); k.geometry.dispose(); k.material.dispose(); });
      idler.forEach((id, i) => { const k = kisiMesh(id); k.position.set(YER[i].x, dik, YER[i].z); k.userData.yer = k.position.clone(); scene.add(k); evdekiler.push(k); });
      golgeYenile();
    },
    ziyaretci(id, nefes) {
      if (ziyaretci) { scene.remove(ziyaretci); ziyaretci.geometry.dispose(); ziyaretci.material.dispose(); ziyaretci = null; }
      if (id) { ziyaretci = kisiMesh(id); ziyaretci.position.set(0.05, dik, -5.7); ziyaretci.userData.yer = ziyaretci.position.clone(); scene.add(ziyaretci); d.nefes = nefes;
        ziyaretci.userData.bacak = [-0.095, 0.095].map((x) => bacakYap(ziyaretci, x)); }
    },
    siluet(p) { siluet.visible = !!p; if (p) siluet.position.set(p[0], 0.5, p[1]); },
    siluetZ: () => (siluet.visible ? siluet.position.z : null),
    // Kişiyi canlandırır; hareketin süresini (ms) döner
    hareket(id, ad) { const k = bul(id); if (!k) return 0; k.userData.an = { tur: HAREKET[ad], t: 0, ev: k !== ziyaretci }; return HAREKET[ad].sure * 1000; },
    tuzSavur(id) {
      const k = bul(id); if (!k) return; const bas = new THREE.Vector3(0.22, -0.3, -0.35).applyMatrix4(camera.matrixWorld);
      const hedef = new THREE.Vector3(k.position.x, k.position.y + k.userData.h * 0.82, k.position.z); const v = new THREE.Vector3();
      for (let i = 0; i < 240; i++) { v.copy(hedef).sub(bas).divideScalar(0.2 + Math.random() * 0.12); v.x += (Math.random() - 0.5) * 1.6; v.y += (Math.random() - 0.35) * 1.5; v.z *= 0.92 + Math.random() * 0.1; tuzlar.at(bas.x, bas.y, bas.z, v.x, v.y, v.z, 0.22 + Math.random() * 0.12 + (Math.random() < 0.35 ? 0.4 : 0)); }
    },
    // ---- Gece sahneleri ----
    uyku(a) { d.uyku = a; d.simsek = 0; faz(d.gece); if (a) son.uniforms.poz.value = 1.6; },
    sahneKamera(kare, hiz = 0) { d.kamera = 'sahne'; d.kare = kare; d.kareHiz = hiz || 1e4; },
    sahneKisi(ad, id, x, z, { karart = 1, poz: p = 'kisi' } = {}) {
      const k = kisiMesh(id); k.position.set(x, dik, z); k.userData.yer = k.position.clone(); k.userData.taban = { karart, poz: p }; k.userData.u.uKarart.value = karart;
      pozKoy(k, p); k.userData.bacak = [-0.095, 0.095].map((b) => bacakYap(k, b)); scene.add(k); sahnedekiler.set(ad, k);
    },
    sahneYuru(ad, x, z, hiz = 1) { const k = sahnedekiler.get(ad); if (k) k.userData.yol = [x, z, hiz]; },
    sahneSil(ad) { for (const [a, k] of sahnedekiler) if (!ad || a === ad) { scene.remove(k); k.geometry.dispose(); k.material.dispose(); k.userData.bacak.forEach((b) => b.geometry.dispose()); sahnedekiler.delete(a); } },
    kapiVur(g) { d.zorHiz += g * 6; if (g > 0.5) for (let i = 0; i < 26 * g; i++) { const ust = Math.random() < 0.6; tuzlar.at(ust ? (Math.random() - 0.5) * 1.05 : (Math.random() < 0.5 ? -0.5 : 0.5), ust ? 2.1 : Math.random() * 2, -4.88, (Math.random() - 0.5) * 0.3, -0.1, Math.random() * 0.5, 0.5 + Math.random() * 0.5); } },
    kapiAralik(a) { d.aralikHedef = a; },
    camCatla(n) { catlak.material.opacity = Math.min(1, n * 0.5); catlak.scale.setScalar(0.45 + n * 0.28); },
    masaSavur() { d.masaT = 0; },
    kivilcim(id) { const k = bul(id); if (k) for (let i = 0; i < 70; i++) korlar.at(k.position.x + 0.05, k.position.y + k.userData.h * 0.85, k.position.z + 0.05, (Math.random() - 0.5) * 3.5, Math.random() * 2.2, (Math.random() - 0.2) * 2, 0.25 + Math.random() * 0.6); },
  };
}
