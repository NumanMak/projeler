import * as THREE from '../vendor/three.module.js';

const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });

function kutu(w, h, d, x, y, z, c) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z);
  return m;
}

// Ziyaretçi/evdeki için prosedürel low-poly insan. Önü +z'ye bakar.
// Belirtiler başta gizlidir; applyReveal yalnızca yapılan testlere göre gösterir.
export function buildPerson(v) {
  const g = new THREE.Group();
  const s = v.gorunum;
  const p = {};
  g.add(kutu(0.55 * s.kilo, 0.75, 0.3 * s.kilo, 0, 1.0, 0, s.kiyafet));
  g.add(kutu(0.2, 0.7, 0.22, -0.14, 0.35, 0, 0x2a2a30));
  g.add(kutu(0.2, 0.7, 0.22, 0.14, 0.35, 0, 0x2a2a30));
  g.add(kutu(0.32, 0.34, 0.3, 0, 1.58, 0, s.ten));
  g.add(kutu(0.34, 0.12, 0.32, 0, 1.78, 0, s.sac));
  g.add(kutu(0.34, 0.3, 0.06, 0, 1.62, -0.13, s.sac));
  for (const x of [-0.08, 0.08]) {
    g.add(kutu(0.07, 0.05, 0.02, x, 1.6, 0.155, 0xeeeeee));
    g.add(kutu(0.14, 0.6, 0.16, x * 4.75, 1.0, 0, s.kiyafet));
    g.add(kutu(0.14, 0.14, 0.14, x * 4.75, 0.62, 0, s.ten));
  }
  p.pupil = new THREE.Group();
  p.pupilV = new THREE.Group();
  for (const x of [-0.08, 0.08]) {
    p.pupil.add(kutu(0.03, 0.04, 0.01, x, 1.6, 0.17, 0x111111));
    p.pupilV.add(kutu(0.012, 0.07, 0.01, x, 1.6, 0.17, 0x000000));
  }
  p.pupilV.visible = false;
  g.add(p.pupil, p.pupilV);
  g.add(kutu(0.12, 0.03, 0.01, 0, 1.5, 0.155, 0x220808));
  p.disEkstra = kutu(0.12, 0.02, 0.01, 0, 1.53, 0.16, 0xf2f2e0);
  p.disEkstra.visible = false;
  g.add(p.disEkstra);
  p.parmak6 = kutu(0.04, 0.1, 0.04, 0.45, 0.55, 0.06, s.ten);
  p.parmak6.visible = false;
  g.add(p.parmak6);
  p.golge = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 8),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 }),
  );
  p.golge.rotation.x = -Math.PI / 2;
  p.golge.position.y = 0.02;
  p.golge.visible = false;
  g.add(p.golge);
  g.scale.set(1, s.boy, 1);
  g.userData.p = p;
  applyReveal(g, v);
  return g;
}

export function applyReveal(g, v) {
  const has = (k) => v.belirtiler.includes(k);
  const done = (t, s) => v.bulgular.some((b) => b.test === t && b.sec === s);
  const P = g.userData.p;
  if (done('gorsel', 'yuz')) {
    P.disEkstra.visible = has('disFazla');
    P.pupilV.visible = has('gozDikey');
    P.pupil.visible = !has('gozDikey');
  }
  if (done('gorsel', 'el')) P.parmak6.visible = has('parmak6');
  if (done('gorsel', 'golge')) P.golge.visible = !has('golgeYok');
}
