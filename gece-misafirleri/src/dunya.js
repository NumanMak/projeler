// 3D daire: geometri, ışık, hareket, son işlem. Oyun kurallarını bilmez.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const H = 2.6;
const KAL = 0.14;
const R = 0.26;
const GOZ = 1.62;
const DIK = 0.56; // kişi görsellerinin alt kenarının yerden yüksekliği (görseller diz üstünden kesik)

// İçeri alınanların durduğu yerler: kanepenin ve mutfak masasının arkası
const YER = [[2.85, -4.6], [4.35, -4.6], [-3.1, -3.65], [3.6, -4.62], [-4.2, -3.65]];

export async function dunyaKur(canvas, olcu, kisiler, ilerleme = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.03, 80);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  // ---------- Dokular ----------
  const yukleyici = new THREE.TextureLoader();
  const adlar = ['duvarkagidi', 'parke', 'siva', 'fayans', 'ceviz', 'kumas', 'kilim', 'beton', 'spiker'];
  const dosyalar = [...adlar.map((a) => [a, `gorsel/${a}.jpg`]), ...Object.keys(olcu).map((k) => ['kisi-' + k, `gorsel/kisi-${k}.webp`])];
  const doku = {};
  let biten = 0;
  await Promise.all(dosyalar.map(async ([ad, yol]) => {
    const t = await yukleyici.loadAsync(yol);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (!ad.startsWith('kisi') && ad !== 'spiker') t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    doku[ad] = t;
    ilerleme(++biten / dosyalar.length);
  }));
  // Kodla çizilen dokular: mozaik merdiven zemini, karşı apartmanın cephesi
  const tuval = (w, h, ciz) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  doku.mozaik = tuval(1024, 1024, (g) => {
    g.fillStyle = '#8d887b'; g.fillRect(0, 0, 1024, 1024);
    const renk = ['#5b574e', '#b8b1a0', '#77705f', '#a39a86', '#3f3d39', '#cdc6b5', '#7b5a48'];
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = renk[Math.floor(Math.random() * renk.length)]; g.globalAlpha = 0.5 + Math.random() * 0.5;
      const x = Math.random() * 1024; const y = Math.random() * 1024; const r = 1.5 + Math.random() ** 3 * 11; const a0 = Math.random() * 6;
      g.beginPath(); for (let k = 0; k < 5; k++) { const a = a0 + k * 1.257; const q = r * (0.6 + Math.random() * 0.5); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill();
    }
    g.globalAlpha = 1; g.fillStyle = '#6b665b'; g.fillRect(0, 0, 1024, 3); g.fillRect(0, 0, 3, 1024);
  });

  const M = (ad, renk = 0xffffff, rough = 0.85, bump = 1.2) => new THREE.MeshStandardMaterial({ map: doku[ad], bumpMap: doku[ad], bumpScale: bump, color: renk, roughness: rough });
  const D = (renk, rough = 0.7, metal = 0) => new THREE.MeshStandardMaterial({ color: renk, roughness: rough, metalness: metal });
  const mat = {
    kagit: M('duvarkagidi', 0xb39f7e, 0.95, 0.6), salon: M('duvarkagidi', 0xa3a07c, 0.95, 0.6), siva: M('siva', 0xc2b89c, 0.95, 1.5), tavan: M('siva', 0x8f8a7c, 1, 1),
    parke: M('parke', 0xb09a86, 0.5, 2), fayans: M('fayans', 0xb5b5a8, 0.4, 1), ceviz: M('ceviz', 0xb08a70, 0.5, 1),
    kapi: M('ceviz', 0x7d5a44, 0.5, 1.5), kanepe: M('kumas', 0x8d7a50, 1, 2), kilim: M('kilim', 0xb0a090, 1, 2), beton: M('beton', 0x8a8d90, 0.7, 3),
    beyaz: D(0x9a968a, 0.5), perde: M('kumas', 0x7a5a40, 1, 2), metal: D(0x8a8a86, 0.35, 0.8), pirinc: D(0xa8803a, 0.35, 0.9), siyah: D(0x111111, 0.4),
    ortu: M('kilim', 0x9a8c88, 1, 1.5), carsaf: M('kumas', 0xcfc6b4, 1, 1.5),
    mozaik: M('mozaik', 0xb0aca0, 0.38, 0.3), yagli: M('siva', 0x6f8a72, 0.32, 1.2), badana: M('siva', 0xb0a88e, 0.95, 1.5), demir: D(0x23292a, 0.45, 0.6),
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

  // ---------- Daire ----------
  const kp = (a, b) => ({ a, b, y0: 0, y1: 2.08 });
  const pn = (a, b) => ({ a, b, y0: 0.9, y1: 2.15 });
  duvar('x', -5, -1.07, 1.07, mat.yagli, mat.kagit, [kp(-0.52, 0.52)]);
  duvar('x', -5, 1.07, 6.5, mat.beton, mat.salon);
  duvar('x', -4, -5, -1, mat.beton, mat.siva);
  duvar('x', 1, -5, -1, mat.siva, mat.beton);
  duvar('x', 1, -1, 1, mat.kagit, mat.beton);
  duvar('x', 1, 1, 6.5, mat.salon, mat.beton);
  duvar('z', -5, -4, 1, mat.beton, mat.siva, [pn(-2.1, -0.7)]);
  duvar('z', -1, -5, 1, mat.siva, mat.kagit, [kp(-1.9, -0.9)]);
  duvar('z', 1, -5, 1, mat.kagit, mat.salon, [kp(-2.2, -1.1)]);
  duvar('z', 6.5, -5, 1, mat.salon, mat.beton, [pn(-3.2, -1.2)]);
  kutu(4, 0.1, 5, -3, -0.05, -1.5, mat.fayans, { olcek: 1.6 });
  kutu(7.5, 0.1, 6, 2.75, -0.05, -2, mat.parke, { olcek: 1.6 });
  kutu(12, 0.1, 6.2, 0.75, H + 0.05, -2, mat.tavan, { olcek: 2.5 });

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
  kutu(0.8, 0.02, 0.5, 0, 0.012, -4.55, mat.ortu, { golge: false });
  const paspas = kutu(0.75, 0.02, 0.45, 0, 0.012, -5.45, D(0x3d3022, 1), { golge: false }); paspas.rotation.y = 0.04;

  // ---------- Merdiven boşluğu ----------
  kutu(4.4, 0.12, 2, 0, -0.06, -6.05, mat.mozaik, { olcek: 1.1 });
  const boya = (w, d, x, z, y0 = -2.6, y1 = 5.2) => { kutu(w, 1.4 - y0, d, x, (1.4 + y0) / 2, z, mat.yagli, { olcek: 2 }); kutu(w, y1 - 1.4, d, x, (y1 + 1.4) / 2, z, mat.badana, { olcek: 2 }); kutu(w + 0.01, 0.025, d + 0.01, x, 1.4, z, mat.demir); };
  boya(0.14, 5.3, -2.27, -7.65); boya(0.14, 5.3, 2.27, -7.65); boya(4.6, 0.14, 0, -10.3);
  boya(1.2, 0.14, -1.66, -5.02, 0); boya(1.2, 0.14, 1.66, -5.02, 0); kutu(2.2, 3.2, 0.13, 0, 3.7, -5.03, mat.badana);
  kutu(4.6, 0.1, 5.4, 0, 5.2, -7.6, mat.tavan); kutu(4.4, 0.14, 1.9, 0, 2.72, -6, mat.tavan);
  for (let i = 0; i < 9; i++) { // soldan çıkan, sağdan inen kol
    const z = -7.05 - (i + 0.5) * 0.29;
    kutu(2.95, 0.17 * (i + 1), 0.29, -0.725, 0.17 * (i + 1) / 2, z, mat.mozaik, { olcek: 1.1 });
    kutu(1.4, 0.17, 0.29, 1.5, -0.17 * (i + 1) - 0.085, z, mat.mozaik, { olcek: 1.1 });
  }
  const korkuluk = (x0, y0, z0, x1, y1, z1, n) => {
    const a = new THREE.Vector3(x0, y0 + 0.9, z0); const b = new THREE.Vector3(x1, y1 + 0.9, z1);
    const t = ekle(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, a.distanceTo(b), 10), mat.ceviz)); t.position.copy(a).add(b).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    for (let i = 0; i <= n; i++) { const k = i / n; silindir(0.009, 0.009, 0.9, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + 0.45, z0 + (z1 - z0) * k, mat.demir, 6); }
  };
  korkuluk(0.72, 0.1, -7.05, 0.72, 1.6, -9.6, 16); korkuluk(0.8, 0, -7.02, 2.2, 0, -7.02, 9);
  // karşı komşunun kapısı, sayaç kutusu, kablo
  kutu(0.06, 2.05, 0.9, -2.19, 1.03, -6, mat.ceviz); kutu(0.03, 1.7, 0.6, -2.15, 1.05, -6, mat.kapi); const tk = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), mat.pirinc); tk.position.set(-2.11, 1, -5.68); ev.add(tk);
  kutu(0.1, 0.55, 0.42, 2.16, 1.65, -6.2, mat.demir); silindir(0.012, 0.012, 2.4, 2.18, 1.4, -5.75, mat.siyah, 6);

  // ---------- Sokak: karşı apartmanlar ----------
  const cepheMat = new THREE.MeshBasicMaterial({ fog: true, vertexColors: false, map: tuval(1024, 1024, (g) => {
    g.fillStyle = '#8b8577'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,36,30' : '190,180,160'},${Math.random() * 0.09})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 6 + Math.random() * 70, 60 + Math.random() * 320); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) {
      const x = i * 256 + 40; const y = k * 256 + 34; const b = (i + k) % 2 === 0;
      g.fillStyle = '#4c483f'; g.fillRect(x - 7, y - 7, 134, b ? 178 : 134);
      const c = g.createLinearGradient(x, y, x + 60, y + 130); c.addColorStop(0, '#2a3037'); c.addColorStop(1, '#101316'); g.fillStyle = c; g.fillRect(x, y, 120, b ? 170 : 120);
      g.fillStyle = '#6b6658'; g.fillRect(x + 57, y, 6, b ? 170 : 120);
      if (Math.random() < 0.6) { g.fillStyle = 'rgba(150,140,115,.55)'; g.fillRect(x, y, 30 + Math.random() * 60, b ? 170 : 120); }
      if (b) { g.fillStyle = '#5e5a50'; g.fillRect(x - 32, y + 120, 184, 66); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x - 32, y + 186, 184, 12); }
      else { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 7, y + 127, 134, 9); }
    }
  }) });
  for (const [yon, uz] of [[1, 15], [-1, -13]]) for (let i = -2; i <= 2; i++) {
    const g = new THREE.BoxGeometry(6, 16 + (i * i * 7) % 5, 8.2); const m = new THREE.Mesh(g, cepheMat);
    m.position.set(uz + yon * 3 + ((i * 7) % 3) * 0.5, -3, i * 8.6 - 2); scene.add(m);
  }
  const cam = new THREE.MeshStandardMaterial({ color: 0x8899aa, transparent: true, opacity: 0.12, roughness: 0.05 });
  for (const [x, z, w] of [[6.5, -2.2, 2], [-5, -1.4, 1.4]]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.25), cam); c.position.set(x, 1.52, z); c.rotation.y = Math.PI / 2; scene.add(c); }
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
  perde(6.5, -3.3, true, -1); perde(6.5, -2.95, true, -1); perde(6.5, -1.1, true, -1); perde(6.5, -1.45, true, -1); perde(-5, -2.2, true, 1); perde(-5, -0.6, true, 1);
  for (const [x, z] of [[6.36, -2.2], [-4.86, -1.4]]) silindir(0.014, 0.014, 2.7, x, 2.3, z, mat.pirinc, 8).rotation.x = Math.PI / 2;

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
  kanepe(3.6, -3.85, 2.6, mat.kanepe);
  const battaniye = yumusak(0.9, 0.06, 0.66, 4.2, 0.58, -3.76, mat.ortu, 0.03); battaniye.rotation.y = 0.1; yumusak(0.5, 0.14, 0.34, 2.75, 0.62, -3.75, mat.carsaf, 0.06).rotation.set(0.1, 0.2, 0.1);
  const dolap = (w, h, d, x, z) => { kutu(w, h, d, x, h / 2, z, mat.ceviz, { carp: true }); kutu(w + 0.05, 0.035, d + 0.05, x, h + 0.015, z, mat.ceviz); };
  dolap(0.7, 0.95, 0.9, 1.6, -4.45); dolap(0.8, 0.95, 0.9, 5.65, -4.45);
  const abajur = (x, z, y) => {
    silindir(0.09, 0.11, 0.03, x, y + 0.015, z, mat.pirinc); silindir(0.015, 0.015, 0.28, x, y + 0.16, z, mat.pirinc, 8);
    const m = new THREE.MeshStandardMaterial({ map: doku.kumas, color: 0xd8b07a, emissive: 0xffa040, emissiveMap: doku.kumas, emissiveIntensity: 1.2, side: THREE.DoubleSide });
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.22, 20, 1, true), m); g.position.set(x, y + 0.38, z); ev.add(g);
    return m;
  };
  const abajurlar = [abajur(5.55, -4.4, 0.97)];
  kutu(1.1, 0.04, 0.6, 3.6, 0.42, -2.3, mat.ceviz, { carp: true });
  for (const a of [-1, 1]) for (const b of [-1, 1]) kutu(0.05, 0.4, 0.05, 3.6 + a * 0.5, 0.2, -2.3 + b * 0.25, mat.ceviz);
  silindir(0.035, 0.028, 0.08, 3.8, 0.48, -2.2, D(0x7a2a18, 0.2)); silindir(0.06, 0.05, 0.012, 3.8, 0.445, -2.2, mat.beyaz); silindir(0.07, 0.06, 0.03, 3.35, 0.455, -2.4, D(0x3a4a44, 0.3));
  const hali = (w, d, x, z) => { const k = ekle(new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, d), mat.kilim), false); k.position.set(x, 0.008, z); };
  hali(3, 1.9, 3.6, -2.2); hali(0.95, 3, 0, -1.9);
  // televizyon ve radyo
  dolap(1.3, 0.55, 0.45, 3.6, 0.62);
  yumusak(0.82, 0.62, 0.42, 3.6, 0.9, 0.66, mat.ceviz, 0.03); kutu(0.6, 0.48, 0.02, 3.52, 0.9, 0.44, mat.siyah);
  const tvMat = new THREE.MeshBasicMaterial({ map: doku.spiker, color: 0x000000 });
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.42), tvMat); tv.position.set(3.52, 0.9, 0.427); tv.rotation.y = Math.PI; ev.add(tv);
  for (const y of [1.02, 0.94]) silindir(0.022, 0.022, 0.02, 3.92, y, 0.44, mat.metal, 12).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) silindir(0.004, 0.004, 0.55, 3.6 + s * 0.13, 1.45, 0.66, mat.metal, 6).rotation.z = -s * 0.5;
  dolap(1, 1.75, 0.4, 5.75, 0.7); for (let i = 0; i < 26; i++) { const h = 0.2 + Math.random() * 0.07; kutu(0.028, h, 0.05, 5.36 + (i % 13) * 0.06, 0.72 + Math.floor(i / 13) * 0.42 + h / 2, 0.48, D([0x5a2a22, 0x2e3c44, 0x57503a, 0x70603c, 0x2f3a2c][i % 5], 0.9)); }
  dolap(0.9, 0.8, 0.45, 1.75, 0.68); yumusak(0.36, 0.22, 0.14, 1.75, 0.94, 0.66, mat.ceviz, 0.02); silindir(0.07, 0.07, 0.01, 1.68, 0.94, 0.585, mat.siyah, 20).rotation.x = Math.PI / 2;
  // mutfak
  kutu(2.7, 0.86, 0.6, -3.5, 0.43, 0.63, mat.beyaz, { carp: true }); kutu(2.74, 0.04, 0.64, -3.5, 0.88, 0.61, mat.beton, { olcek: 1 });
  kutu(2.7, 0.55, 0.02, -3.5, 1.18, 0.92, mat.fayans, { olcek: 0.8 });
  for (let i = 0; i < 4; i++) { kutu(0.62, 0.72, 0.02, -4.5 + i * 0.67, 0.45, 0.32, mat.beyaz); kutu(0.12, 0.015, 0.02, -4.5 + i * 0.67, 0.74, 0.3, mat.metal); kutu(0.62, 0.6, 0.02, -4.5 + i * 0.67, 1.8, 0.6, mat.beyaz); kutu(0.015, 0.12, 0.02, -4.25 + i * 0.67, 1.62, 0.58, mat.metal); }
  kutu(2.7, 0.64, 0.32, -3.5, 1.8, 0.77, mat.beyaz);
  silindir(0.13, 0.12, 0.17, -4.3, 0.99, 0.62, D(0x9a3a2a, 0.3)); silindir(0.1, 0.11, 0.13, -3.2, 0.97, 0.62, mat.metal); for (let i = 0; i < 4; i++) silindir(0.038, 0.038, 0.11, -2.75 + i * 0.09, 0.955, 0.7, i % 2 ? mat.metal : D(0x7c4028, 0.4, 0.5));
  yumusak(0.68, 1.75, 0.65, -1.5, 0.88, 0.58, D(0x8f9286, 0.35), 0.05); kutu(0.03, 0.4, 0.04, -1.74, 1.2, 0.23, mat.metal); engel.push([-1.9, -1, 0.25, 1]);
  const masa = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.76, 0.85, 3, 0.03), mat.carsaf); masa.position.set(-3.65, 0.4, -2.85); ekle(masa); engel.push([-5, -2.55, -4, -2.4]);
  silindir(0.09, 0.05, 0.06, -3.9, 0.81, -2.8, mat.beyaz); silindir(0.035, 0.035, 0.22, -3.3, 0.89, -2.95, D(0x2a4030, 0.15)); silindir(0.03, 0.03, 0.1, -3.55, 0.83, -2.65, D(0xcfc7a8, 0.6));
  // hol: portmanto, ecza dolabı, çerçeveler
  kutu(0.05, 0.12, 1, 0.9, 1.7, -3.5, mat.ceviz); for (let i = 0; i < 4; i++) silindir(0.012, 0.012, 0.1, 0.84, 1.7, -3.9 + i * 0.27, mat.pirinc, 8).rotation.z = Math.PI / 2;
  yumusak(0.16, 0.85, 0.36, 0.83, 1.25, -3.63, D(0x2a2c2a, 1), 0.07);
  dolap(0.8, 0.8, 0.32, 0, 0.75);
  kutu(0.62, 0.7, 0.14, 0, 1.6, 0.86, mat.beyaz); const ayna = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.62), new THREE.MeshStandardMaterial({ color: 0x59636a, metalness: 1, roughness: 0.12 })); ayna.position.set(0, 1.6, 0.785); ayna.rotation.y = Math.PI; ev.add(ayna);
  kutu(0.03, 0.12, 0.005, 0.2, 1.42, 0.783, D(0xa02820)); kutu(0.12, 0.03, 0.005, 0.2, 1.42, 0.782, D(0xa02820));
  const cerceve = (x, y, z, ry, foto, w = 0.42, h = 0.52) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.rotation.z = 0.02;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), mat.ceviz)); const f = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), new THREE.MeshStandardMaterial({ map: foto, color: 0xb09a78, roughness: 0.4 })); f.position.z = 0.017; g.add(f); ev.add(g);
  };
  cerceve(-0.915, 1.6, -3.2, Math.PI / 2, doku.kilim); cerceve(3.6, 1.75, -4.915, 0, doku.kilim, 0.9, 0.6);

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
  ampul(0, -2.4, 5); ampul(3.6, -2.2, 9); ampul(-3, -1.4, 7);
  const sahanlik = new THREE.SpotLight(0xffc890, 0, 8, 1.05, 0.7, 1.5);
  sahanlik.position.set(0.25, 2.55, -5.35); sahanlik.target.position.set(0, 0.9, -6.05);
  const dip = new THREE.PointLight(0x9fb8a8, 0, 7, 1.6); dip.position.set(-0.9, 4.2, -9);
  scene.add(sahanlik, sahanlik.target, dip);
  const tvIsik = new THREE.PointLight(0x86a8ff, 0, 4.5, 1.8); tvIsik.position.set(3.52, 0.95, 0); scene.add(tvIsik);
  const gunler = [[5.4, -2.2], [-4, -1.4], [0, -2.4]].map(([x, z]) => { const l = new THREE.PointLight(0xffb676, 0, 8, 1.4); l.position.set(x, 1.7, z); scene.add(l); return l; });
  const fener = new THREE.SpotLight(0xfff0d8, 0, 18, 0.42, 0.6, 0.9);
  fener.position.set(0.18, -0.16, 0); fener.target.position.set(0, -0.05, -3); camera.add(fener, fener.target);
  scene.fog = new THREE.FogExp2(0x05070b, 0.03);

  // ---------- Tabanca ----------
  const silah = new THREE.Group(); camera.add(silah); silah.visible = false;
  {
    const govde = D(0x34363a, 0.38, 0.35); const kabza = M('ceviz', 0x6a4632, 0.6, 1); const ten = M('kumas', 0x2b2622, 0.75, 1);
    const p = (g, m, x, y, z, rx = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.rotation.x = rx; silah.add(k); return k; };
    p(new RoundedBoxGeometry(0.03, 0.036, 0.2, 2, 0.006), govde, 0, 0.03, -0.05); p(new RoundedBoxGeometry(0.026, 0.024, 0.17, 2, 0.005), govde, 0, 0.004, -0.045);
    p(new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 14), mat.siyah, 0, 0.032, -0.152, Math.PI / 2); p(new THREE.BoxGeometry(0.004, 0.008, 0.008), govde, 0, 0.052, -0.14); p(new THREE.BoxGeometry(0.014, 0.008, 0.008), govde, 0, 0.052, 0.04);
    for (let i = 0; i < 6; i++) p(new THREE.BoxGeometry(0.031, 0.024, 0.0025), mat.siyah, 0, 0.032, 0.015 + i * 0.006);
    p(new RoundedBoxGeometry(0.03, 0.11, 0.045, 2, 0.008), kabza, 0, -0.045, 0.028, -0.22); const h = p(new THREE.TorusGeometry(0.019, 0.003, 6, 14), govde, 0, -0.018, -0.02); h.rotation.y = Math.PI / 2;
    // el: avuç ve parmaklar
    p(new RoundedBoxGeometry(0.044, 0.078, 0.044, 6, 0.018), ten, 0.008, -0.052, 0.046, -0.22);
    for (let i = 0; i < 3; i++) { const f = p(new THREE.CapsuleGeometry(0.0095, 0.04, 8, 18), ten, 0, -0.03 - i * 0.021, 0.004 + i * 0.005); f.rotation.z = Math.PI / 2; }
    const t = p(new THREE.CapsuleGeometry(0.0085, 0.035, 8, 18), ten, 0.019, -0.012, -0.004); t.rotation.x = Math.PI / 2; const b = p(new THREE.CapsuleGeometry(0.01, 0.038, 8, 18), ten, -0.019, 0.004, 0.028); b.rotation.x = Math.PI / 2;
    const kol = p(new THREE.CylinderGeometry(0.036, 0.055, 0.34, 18), M('kumas', 0x3c4038, 1, 2), 0.02, -0.14, 0.2, 1.05); kol.castShadow = false;
  }
  const parlama = new THREE.PointLight(0xffd9a0, 0, 9, 1.4); parlama.position.set(0.05, 0, -0.6); camera.add(parlama);
  const alev = new THREE.Sprite(new THREE.SpriteMaterial({ map: tuval(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,250,220,1)'); d.addColorStop(0.3, 'rgba(255,190,90,.9)'); d.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); alev.position.set(0, 0.032, -0.2); alev.visible = false; silah.add(alev);

  // ---------- Toz ----------
  const TN = 260; const tp = new Float32Array(TN * 3); for (let i = 0; i < TN; i++) tp.set([-5 + Math.random() * 11.5, Math.random() * 2.5, -7 + Math.random() * 8], i * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  const toz = new THREE.Points(tg, new THREE.PointsMaterial({ color: 0xffdcb0, size: 0.004, transparent: true, opacity: 0.35, depthWrite: false })); scene.add(toz);

  // ---------- Kişiler ----------
  function kisiMesh(id) {
    const o = olcu[id]; const h = kisiler[id].boy - DIK; const w = h * o.oran;
    const g = new THREE.PlaneGeometry(w, h); g.translate((0.5 - o.goz[0]) * w, h / 2, 0);
    const m = new THREE.MeshStandardMaterial({ map: doku['kisi-' + id], alphaTest: 0.5, roughness: 0.9, color: new THREE.Color(2.2, 2.2, 2.2), side: THREE.DoubleSide });
    const k = new THREE.Mesh(g, m); k.rotation.order = 'YXZ'; k.userData = { id, w, h, faz: Math.random() * 9 };
    return k;
  }
  const evdekiler = [];
  let ziyaretci = null;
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
  const oyuncu = { x: 0, z: -0.4, yaw: 0, pitch: 0 };
  const d = { gece: true, fener: false, tv: false, kapi: 0, kapiHedef: 0, kamera: 'serbest', gec: 0, konus: 0, titre: 0, sarsinti: 0, adim: 0, silah: 0, silahHedef: 0, tepme: 0, alev: 0, hareket: null, korku: 0 };

  function faz(gece) {
    d.gece = gece;
    gunler.forEach((l, i) => { l.intensity = gece ? 0 : i === 2 ? 1.6 : 9; });
    cepheMat.color.set(gece ? 0x1c2636 : 0xffd3a0).multiplyScalar(gece ? 0.5 : 5);
    scene.fog.color.setHex(gece ? 0x05070b : 0xc98a52); scene.fog.density = gece ? 0.03 : 0.022;
    scene.background = gece ? new THREE.Color(0x070b14) : new THREE.Color(0xffc27a).multiplyScalar(4);
    if (!gece) scene.fog.density = 0.012;
    ortam.color.setHex(gece ? 0x8fa0b8 : 0xffd2a4); ortam.intensity = gece ? 0.5 : 1.5;
    son.uniforms.poz.value = gece ? 1.15 : 0.95;
    abajurlar.forEach((m) => { m.emissiveIntensity = gece ? 1.1 : 0; });
    golgeYenile();
  }

  const noktalar = [
    { id: 'kapi', x: 0, y: 1.3, z: -5, r: 2 }, { id: 'tv', x: 3.52, y: 0.9, z: 0.45, r: 2.3 }, { id: 'yatak', x: 3.6, y: 0.55, z: -3.75, r: 2.2 },
    { id: 'dolap', x: -3.5, y: 1.75, z: 0.6, r: 2.2 }, { id: 'ecza', x: 0, y: 1.6, z: 0.8, r: 1.9 },
  ];
  const oda = (x) => (x < -1 ? -1 : x > 1 ? 1 : 0);
  const v3 = new THREE.Vector3(); const yon = new THREE.Vector3();
  function yakin() {
    camera.getWorldDirection(yon); let en = null; let puan = 0.84;
    for (const n of [...noktalar, ...evdekiler.map((k) => ({ id: 'kisi:' + k.userData.id, x: k.position.x, y: 1.45, z: k.position.z, r: 3.4 }))]) {
      if (Math.hypot(n.x - oyuncu.x, n.z - oyuncu.z) > n.r || oda(n.x) !== oda(oyuncu.x)) continue;
      const p = v3.set(n.x, n.y, n.z).sub(camera.position).normalize().dot(yon); if (p > puan) { puan = p; en = n.id; }
    }
    return en;
  }
  const carpar = (x, z) => engel.some((e) => x > e[0] - R && x < e[1] + R && z > e[2] - R && z < e[3] + R) || z < -4.6;
  function yuru(ileri, sag, hiz, dt) {
    const u = Math.hypot(ileri, sag); if (!u) return false;
    const f = (ileri / u) * hiz * dt; const s = (sag / u) * hiz * dt; const ox = oyuncu.x; const oz = oyuncu.z;
    const dx = -Math.sin(oyuncu.yaw) * f + Math.cos(oyuncu.yaw) * s; const dz = -Math.cos(oyuncu.yaw) * f - Math.sin(oyuncu.yaw) * s;
    if (!carpar(oyuncu.x + dx, oyuncu.z)) oyuncu.x += dx;
    if (!carpar(oyuncu.x, oyuncu.z + dz)) oyuncu.z += dz;
    const once = Math.floor(d.adim / 0.75); d.adim += Math.hypot(oyuncu.x - ox, oyuncu.z - oz);
    return Math.floor(d.adim / 0.75) !== once;
  }

  const poz = new THREE.Vector3(0, GOZ, -0.4); let yaw = 0; let pitch = 0; let fov = 70;
  const aci = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const bakis = (x, y, z, hx, hy, hz, f) => [x, y, z, Math.atan2(x - hx, z - hz), Math.atan2(hy - y, Math.hypot(hx - x, hz - z)), f];
  function guncelle(dt, t) {
    const yavas = Math.min(1, dt * 5); const dar = innerWidth < innerHeight;
    let hp = [oyuncu.x, GOZ + Math.sin(d.adim * 8.4) * 0.018, oyuncu.z, oyuncu.yaw, oyuncu.pitch, 70]; let hiz = 1;
    if (d.kamera === 'kapi') { hp = [0.1, 1.56 + Math.sin(t * 1.3) * 0.004, -3.8, 0.04 + Math.sin(t * 0.4) * 0.006, dar ? 0 : -0.03, dar ? 42 : 37]; hiz = yavas; }
    else if (d.kamera === 'delik') hp = [0, 1.5, -5.07, 0, -0.06, 82];
    else if (d.kamera === 'menu') hp = [0.25, 1.5, -1.3, 0.09 + Math.sin(t * 0.15) * 0.03, 0.01, dar ? 70 : 52];
    else if (d.kamera === 'kisi' && d.hedef) { const h = d.hedef.position; hp = bakis(oyuncu.x, GOZ, oyuncu.z, h.x, 1.45, h.z, 40); hiz = yavas; }
    else if (['goz', 'dis', 'el'].includes(d.kamera) && ziyaretci) { // yüze, ağza ya da ele yaklaş
      const o = olcu[ziyaretci.userData.id]; const n = o[d.kamera]; const hx = ziyaretci.position.x + (n[0] - o.goz[0]) * ziyaretci.userData.w; let hy = DIK + n[1] * ziyaretci.userData.h; if (d.kamera === 'el') hy = Math.max(hy, DIK + 0.16); // görselin kesik alt kenarı kadraja girmesin
      hp = bakis(0.06, d.kamera === 'el' ? 0.95 : 1.56, -4.75, hx + Math.sin(t * 0.9) * 0.004, hy + Math.sin(t * 1.3) * 0.003, ziyaretci.position.z, 14); hiz = Math.min(1, dt * 4);
    } else if (d.gec > 0) { hiz = Math.min(1, dt * 7); d.gec -= dt; }
    poz.lerp(v3.set(hp[0], hp[1], hp[2]), hiz); yaw = aci(yaw, hp[3], hiz); pitch += (hp[4] - pitch) * hiz; fov += (hp[5] - fov) * hiz;
    d.sarsinti = Math.max(0, d.sarsinti - dt * 1.6); const sr = d.sarsinti * 0.05;
    camera.position.copy(poz); camera.rotation.set(pitch + (Math.random() - 0.5) * sr + d.tepme * 0.05, yaw + (Math.random() - 0.5) * sr, 0);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    son.uniforms.delik.value = d.kamera === 'delik' ? 1 : 0;
    d.korku = Math.max(0, d.korku - dt * 0.7); son.uniforms.korku.value = d.korku;
    // ışıklar
    d.titre = Math.max(0, d.titre - dt);
    const boz = d.titre > 0 ? (Math.random() < 0.5 ? 0.12 : 0.9) : 1;
    for (const a of ampuller) { const g = d.gece ? (1 + Math.sin(t * 7 + a.faz) * 0.02 + Math.sin(t * 23 + a.faz * 2) * 0.015) * boz : 0; a.l.intensity = a.guc * g; a.m.color.setRGB(0.05 + 3 * g, 0.045 + 2 * g, 0.04 + 1.1 * g); }
    sahanlik.intensity = (d.gece ? 7 : 3) * boz * (Math.sin(t * 1.7) * Math.sin(t * 5.3) > 0.93 ? 0.45 : 1); dip.intensity = d.gece ? 7 : 9;
    fener.intensity = d.fener || ['goz', 'dis', 'el'].includes(d.kamera) ? (d.fener ? 9 : 0.7) : 0;
    if (d.tv) { tvMat.color.setScalar(0.9 + Math.random() * 0.25); tvIsik.intensity = 1.6 + Math.random() * 0.6; } else { tvMat.color.setScalar(0); tvIsik.intensity = 0; }
    // kapı
    const eski = d.kapi; d.kapi += (d.kapiHedef - d.kapi) * Math.min(1, dt * 3.2); kapi.rotation.y = -d.kapi * 1.62;
    if (Math.abs(eski - d.kapi) > 0.0008) ampuller[0].l.shadow.needsUpdate = true;
    // tabanca: kaldırma, tepme, alev
    d.silah += (d.silahHedef - d.silah) * Math.min(1, dt * 7); d.tepme = Math.max(0, d.tepme - dt * 4.5); d.alev = Math.max(0, d.alev - dt);
    silah.visible = d.silah > 0.02; const s = d.silah;
    silah.position.set(0.1 + Math.sin(t * 1.1) * 0.002, -0.36 + s * 0.265 + Math.sin(t * 1.7) * 0.002, -0.42 + d.tepme * 0.09); silah.rotation.set(-0.9 * (1 - s) + d.tepme * 0.45, 0.1, 0);
    alev.visible = d.alev > 0; alev.scale.setScalar(0.1 + Math.random() * 0.1); parlama.intensity = d.alev > 0 ? 28 : 0;
    // toz
    for (let i = 0; i < TN; i++) { tp[i * 3 + 1] -= dt * 0.02; tp[i * 3] += Math.sin(t * 0.3 + i) * dt * 0.02; if (tp[i * 3 + 1] < 0) tp[i * 3 + 1] = 2.5; } tg.attributes.position.needsUpdate = true;
    // kişiler: sana döner, nefes alır, konuşurken kıpırdar
    d.konus = Math.max(0, d.konus - dt);
    for (const k of [...evdekiler, ziyaretci]) {
      if (!k) continue;
      const dusen = k === ziyaretci && d.hareket?.tur === 'vuruldu';
      if (!dusen) k.rotation.y = Math.atan2(camera.position.x - k.position.x, camera.position.z - k.position.z);
      k.scale.y = 1 + Math.sin(t * 1.5 + k.userData.faz) * 0.0035; k.rotation.z = Math.sin(t * 0.6 + k.userData.faz) * 0.006 + (k === ziyaretci && d.konus > 0 ? Math.sin(t * 9) * 0.004 : 0);
    }
    if (d.hareket && ziyaretci) {
      const h = d.hareket; h.t += dt; const p = Math.min(1, h.t / h.sn); const z = ziyaretci;
      if (h.tur === 'gel') z.position.z = -8.2 + (1 - (1 - p) ** 2) * 2.3, z.position.y = DIK + Math.abs(Math.sin(p * 11)) * 0.025 * (1 - p);
      if (h.tur === 'gir') z.position.z = -5.9 + p * 1.25, z.position.x = 0.05 - p * 0.12, z.position.y = DIK + Math.abs(Math.sin(p * 9)) * 0.03;
      if (h.tur === 'git') z.position.z = -5.9 - p * 1.3, z.position.x = 0.05 - p * 0.9;
      if (h.tur === 'saldir') { const q = p ** 2.4; z.position.z = -5.9 + q * 1.75; z.position.y = DIK + q * 0.03; z.rotation.z += Math.sin(t * 47) * 0.09 * q; z.scale.set(1 + q * 0.12, 1 + q * 0.2, 1); z.material.color.setRGB(2.2 - q * 1.2, 2.2 - q * 1.5, 2.2 - q * 1.5); d.korku = Math.max(d.korku, q); }
      if (h.tur === 'vuruldu') { const q = p ** 1.8; z.position.z = -5.9 - Math.min(1, p * 3) * 0.3 - q * 0.5; z.rotation.x = -q * 1.45; z.position.y = DIK * (1 - q) + 0.05 * q - q * 0.02; z.rotation.z = q * 0.25; }
      if (p >= 1) { d.hareket = null; h.bitti(); }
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
  function ziyaretciKoy(id) {
    if (ziyaretci) { scene.remove(ziyaretci); ziyaretci.geometry.dispose(); ziyaretci.material.dispose(); ziyaretci = null; }
    d.hareket = null;
    if (id) { ziyaretci = kisiMesh(id); ziyaretci.position.set(0.05, DIK, -5.9); scene.add(ziyaretci); }
  }

  faz(true);
  return {
    oyuncu, durum: d, faz, guncelle, ciz, yakin, yuru, kaliteAyar, ziyaretci: ziyaretciKoy,
    bak(dx, dy) { oyuncu.yaw -= dx * 0.0021; oyuncu.pitch = Math.max(-1.3, Math.min(1.3, oyuncu.pitch - dy * 0.0021)); },
    kamera(k, id) { d.hedef = id ? evdekiler.find((e) => e.userData.id === id) : null; if (d.kamera !== 'serbest' && k === 'serbest') d.gec = 0.8; d.kamera = k; },
    kapiAc(a) { d.kapiHedef = a ? 1 : 0; },
    evdekiler(idler) {
      evdekiler.splice(0).forEach((k) => { scene.remove(k); k.geometry.dispose(); k.material.dispose(); });
      idler.forEach((id, i) => { const k = kisiMesh(id); k.position.set(YER[i][0], DIK, YER[i][1]); scene.add(k); evdekiler.push(k); });
    },
    // tur: gel | gir | git | saldir | vuruldu
    oynat: (tur, sn) => new Promise((bitti) => { d.hareket = { tur, sn, t: 0, bitti }; }),
    ates() { d.tepme = 1; d.alev = 0.06; d.sarsinti = 0.8; },
  };
}
