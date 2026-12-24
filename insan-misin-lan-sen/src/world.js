import * as THREE from '../vendor/three.module.js';

const OLCEK = 3; // PS1 hissi: ekranın 1/3 çözünürlüğünde çiz
const R = 0.35; // oyuncu yarıçapı
const SINIR = { x: 7.55, zMin: -5.55, zMax: 5.55 };
export const SLOT_X = [-5.6, -2.8, 0, 2.8, 5.6];

const mat = (c, map) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...(map && { map }) });

function grit(tekrarX, tekrarY) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const v = 190 + Math.floor(Math.random() * 65);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(tekrarX, tekrarY);
  return t;
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 60);
  camera.rotation.order = 'YXZ';
  const player = { x: 0, z: 3, yaw: 0, pitch: 0 };
  const colliders = [];

  function resize() {
    const w = Math.max(160, Math.floor(innerWidth / OLCEK));
    const h = Math.max(120, Math.floor(innerHeight / OLCEK));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  function kutu(w, h, d, x, y, z, color, { map, collide } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, map));
    m.position.set(x, y, z);
    scene.add(m);
    if (collide) colliders.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    return m;
  }

  // --- Ev ---
  const duvar = grit(4, 2);
  const zemin = grit(8, 6);
  kutu(16, 0.2, 12, 0, -0.1, 0, 0x6b5a44, { map: zemin });
  kutu(16, 0.2, 12, 0, 3.3, 0, 0x4a4036);
  kutu(16, 3.2, 0.4, 0, 1.6, 6.2, 0x6f6a5a, { map: duvar });
  kutu(0.4, 3.2, 12, -8.2, 1.6, 0, 0x6f6a5a, { map: duvar });
  kutu(0.4, 3.2, 12, 8.2, 1.6, 0, 0x6f6a5a, { map: duvar });
  kutu(7.2, 3.2, 0.4, -4.4, 1.6, -6.2, 0x6f6a5a, { map: duvar });
  kutu(7.2, 3.2, 0.4, 4.4, 1.6, -6.2, 0x6f6a5a, { map: duvar });
  kutu(1.6, 0.6, 0.4, 0, 2.9, -6.2, 0x6f6a5a, { map: duvar });

  const kapiPivot = new THREE.Group();
  kapiPivot.position.set(-0.8, 0, -6.2);
  const kapiMesh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.12), mat(0x4a2f1c, grit(1, 2)));
  kapiMesh.position.set(0.8, 1.3, 0);
  kapiPivot.add(kapiMesh);
  scene.add(kapiPivot);
  let kapiHedef = 0;

  // Mobilyalar
  kutu(2.4, 0.9, 1.2, -3, 0.45, 0, 0x5a3d26, { collide: true }); // masa
  kutu(0.8, 1, 2, 7.4, 0.5, -2, 0x2a2a2a, { collide: true }); // TV sehpası
  const tvEkran = kutu(0.12, 0.9, 1.4, 6.95, 1.5, -2, 0x222222);
  kutu(1.4, 0.6, 2.4, -7, 0.3, -2.5, 0x3a4a6a, { collide: true }); // yatak
  for (const x of SLOT_X) kutu(1.6, 0.5, 1.4, x, 0.25, 4.9, 0x4f4a42, { collide: true }); // karyolalar

  // Dışarısı
  const dis = kutu(80, 0.2, 80, 0, -0.2, -45, 0x2d3a2a);
  for (let i = 0; i < 14; i++) {
    const a = i * 1.7;
    const t = new THREE.Mesh(new THREE.ConeGeometry(1 + (i % 3) * 0.3, 5, 5), mat(0x1c2c1c));
    t.position.set(Math.sin(a) * 18, 2.5, -14 - (i % 5) * 4);
    scene.add(t);
  }
  const verandaIsik = new THREE.PointLight(0xffd9a0, 0, 14, 1.2);
  verandaIsik.position.set(0, 2.5, -7.4);
  scene.add(verandaIsik);
  kutu(0.2, 0.2, 0.2, 0, 2.5, -6.7, 0xffe0a0);

  // Işıklar
  const ambient = new THREE.AmbientLight(0xffffff, 1);
  scene.add(ambient);
  const tavan = new THREE.PointLight(0xffc880, 1, 24, 1.2);
  tavan.position.set(0, 2.8, 0);
  scene.add(tavan);
  const tvIsik = new THREE.PointLight(0x88aaff, 0, 8, 1.5);
  tvIsik.position.set(6, 1.5, -2);
  scene.add(tvIsik);

  let gece = false;
  let titret = 0;
  scene.fog = new THREE.Fog(0x8fa0aa, 6, 40);
  scene.background = new THREE.Color(0x8fa0aa);

  function setPhase(g) {
    gece = g;
    const renk = g ? 0x04050a : 0x8fa0aa;
    scene.background.setHex(renk);
    scene.fog.color.setHex(renk);
    scene.fog.near = g ? 2 : 6;
    scene.fog.far = g ? 20 : 40;
    ambient.intensity = g ? 0.28 : 0.95;
    tavan.intensity = g ? 14 : 4;
    verandaIsik.intensity = g ? 22 : 0;
    tvIsik.intensity = g ? 3 : 0;
    tvEkran.material.color.setHex(g ? 0x88aaff : 0x222222);
  }
  setPhase(false);

  // --- Kişiler ---
  const kisiler = new THREE.Group();
  scene.add(kisiler);
  let ziyaretci = null;
  function kisileriKoy(modeller) {
    kisiler.clear();
    modeller.forEach((m, i) => {
      m.position.set(SLOT_X[i], 0, 3.6);
      m.rotation.y = Math.PI;
      kisiler.add(m);
    });
  }
  function ziyaretciKoy(m) {
    if (ziyaretci) scene.remove(ziyaretci);
    ziyaretci = m;
    if (m) { m.position.set(0.3, 0, -7.4); m.rotation.y = 0; scene.add(m); }
  }

  // --- Etkileşim noktaları ---
  const noktalar = [
    { id: 'kapi', x: 0, z: -4.9, r: 2.1 },
    { id: 'tv', x: 6.1, z: -2, r: 1.8 },
    { id: 'yatak', x: -5.7, z: -2.5, r: 1.9 },
    ...SLOT_X.map((x, i) => ({ id: 'res' + i, x, z: 3.6, r: 1.3 })),
  ];
  function nearest() {
    let best = null;
    let bd = Infinity;
    for (const n of noktalar) {
      const d = Math.hypot(player.x - n.x, player.z - n.z);
      if (d < n.r && d < bd) { best = n.id; bd = d; }
    }
    return best;
  }

  // --- Hareket ---
  const carpisir = (x, z) => {
    if (x < -SINIR.x || x > SINIR.x || z < SINIR.zMin || z > SINIR.zMax) return true;
    return colliders.some((c) => x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R);
  };
  function hareket(ileri, sag, hiz, dt) {
    const l = Math.hypot(ileri, sag) || 1;
    const f = (ileri / l) * hiz * dt;
    const s = (sag / l) * hiz * dt;
    const dx = -Math.sin(player.yaw) * f + Math.cos(player.yaw) * s;
    const dz = -Math.cos(player.yaw) * f - Math.sin(player.yaw) * s;
    if (!carpisir(player.x + dx, player.z)) player.x += dx;
    if (!carpisir(player.x, player.z + dz)) player.z += dz;
  }
  function bak(dx, dy) {
    player.yaw -= dx * 0.0022;
    player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - dy * 0.0022));
  }

  let sallan = 0;
  function update(dt, yuruyor) {
    sallan += yuruyor ? dt * 9 : 0;
    camera.position.set(player.x, 1.6 + Math.sin(sallan) * 0.03, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    const kapiAci = kapiHedef * 1.25;
    kapiPivot.rotation.y += (kapiAci - kapiPivot.rotation.y) * Math.min(1, dt * 5);
    if (gece) {
      const t = performance.now() / 1000;
      const baz = titret > 0 ? Math.random() * 14 : 12 + Math.sin(t * 3.1) * 1.2 + (Math.random() < 0.02 ? -8 : 0);
      tavan.intensity = Math.max(0, baz);
      tvIsik.intensity = 2.5 + Math.random() * 1.5;
    }
    if (titret > 0) titret -= dt;
    if (ziyaretci) ziyaretci.position.y = Math.sin(performance.now() / 700) * 0.02;
  }

  return {
    player, setPhase, kisileriKoy, ziyaretciKoy, nearest, hareket, bak, update, resize,
    kapiAc: (a) => { kapiHedef = a ? 1 : 0; },
    titret: (sn) => { titret = sn; },
    render: () => renderer.render(scene, camera),
  };
}
