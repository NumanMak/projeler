// Kişi hareketleri: zamana göre poz veren saf fonksiyonlar + kesik görseli büken gölgelendirici.
import * as THREE from 'three';

const gecis = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const tepe = (a, b, c, t) => gecis(a, b, t) - gecis(b, c, t);

// ileri: kameraya doğru (m), yan/dikey (m), egil: geriye bükülme, kafa: baş eğimi (rad),
// titre, yanma, coz (küle dönme), karart: 0-1, poz: görsel adı
export const HAREKET = {
  gel: { sure: 1.8, f: (t) => { const k = 1 - gecis(0, 1.7, t); return { ileri: -3.4 * k, yan: Math.sin(t * 4.6) * 0.06 * k, dikey: -Math.abs(Math.sin(t * 4.6)) * 0.035 * k, kafa: Math.sin(t * 4.6) * 0.05 * k, karart: 0.7 * k, adim: k > 0.02 ? t * 4.6 : 0 }; } },
  git: { sure: 1.9, kal: true, f: (t) => { const k = gecis(0.1, 1.9, t); return { ileri: -3.8 * k, yan: Math.sin(t * 4.6) * 0.06 + 0.5 * k, dikey: -Math.abs(Math.sin(t * 4.6)) * 0.035, kafa: -0.12 * gecis(0, 0.4, t), egil: -0.12 * k, karart: 0.95 * k, adim: t * 4.6 }; } },
  gir: { sure: 0.9, kal: true, f: (t) => { const k = gecis(0, 0.9, t); return { ileri: 0.6 * k, yan: -0.18 * k, dikey: -Math.abs(Math.sin(t * 5)) * 0.03, kafa: 0.07 * k, karart: 0.35 * k }; } },
  // Kapı açılırken korkutmalar: insan da yaratık da aynısını yapar, ipucu vermez.
  // cak: karanlıkta durur, bir anda burnunun dibinde biter
  cak: { sure: 2.5, f: (t) => { const h = gecis(1.05, 1.15, t); const g = gecis(1.75, 2.45, t); const k = h - g; return { ileri: 1.42 * k, karart: 0.96 * (1 - gecis(1.04, 1.08, t)), egil: -0.1 * k, kafa: 0.3 * k, titre: 0.5 * h * (1 - gecis(1.2, 1.7, t)), adim: g > 0 && g < 1 ? t * 4.6 : 0 }; } },
  // bos: eşikte kimse yok; sonra kapının yanından fırlar
  bos: { sure: 4.1, f: (t) => { const h = gecis(2.6, 2.72, t); const g = gecis(3.3, 4.05, t); return { yan: 1.6 * (1 - h), ileri: 1.42 * (h - g), karart: 1 - gecis(2.58, 2.64, t), kafa: -0.42 * (h - g), titre: 0.6 * h * (1 - gecis(2.8, 3.3, t)), adim: g > 0 && g < 1 ? t * 4.6 : 0 }; } },
  // savrul: kapı elinden kurtulup açılır, o çoktan içeri eğilmiştir
  savrul: { sure: 1.9, f: (t) => { const g = gecis(1.05, 1.8, t); return { ileri: 1.15 * (1 - g), karart: 0.9 * (1 - gecis(0.12, 0.2, t)), egil: -0.32 * (1 - g), kafa: 0.2 * (1 - g), titre: 0.4 * (1 - gecis(0.3, 0.8, t)) }; } },
  // insan, yüzüne tuz yedi
  irkil: { sure: 1.6, f: (t) => { const e = tepe(0.18, 0.3, 1.5, t); return { ileri: -0.16 * e, egil: 0.4 * e, kafa: 0.32 * e + Math.sin(t * 24) * 0.05 * e, titre: 0.25 * e, poz: t > 0.18 && t < 1.25 ? 'irkil' : 'kisi' }; } },
  // yaratık, tuz: yanar, savrulur, üstüne atılır, kaçar
  yan: { sure: 3, kal: true, f: (t, ev) => {
    const e = gecis(0.18, 0.3, t); const g = e - gecis(1, 1.3, t); const h = tepe(1.3, 1.52, 1.95, t); const k = gecis(2.05, 2.75, t);
    return { ileri: -0.4 * g + (ev ? 0.55 : 1.02) * h - (ev ? 0 : 3.4) * k, yan: ev ? 0 : 1.5 * k, dikey: -(ev ? 1.7 : 0.55) * k, egil: 0.42 * g - 0.3 * h - 0.5 * k, kafa: (Math.sin(t * 29) * 0.22 + 0.2) * g + Math.sin(t * 40) * 0.1 * h, titre: e * (1 - k * 0.5), yanma: 0.72 * gecis(0.1, 1.45, t), karart: ev ? 0 : 0.8 * k, genis: 1 + 0.12 * h + 0.2 * k, poz: t > 0.18 ? 'yanik' : 'kisi' };
  } },
  // yaratık, maşa: darbe, alev, kül
  kul: { sure: 3.6, kal: true, f: (t) => {
    const e = gecis(0.3, 0.4, t); const s = gecis(0.4, 0.95, t); const c = gecis(1.7, 3.4, t);
    return { ileri: -0.45 * e + 0.25 * s, yan: 0.14 * e * (1 - s), egil: 0.6 * e - 0.4 * s, kafa: 0.7 * e * (1 - s) + Math.sin(t * 27) * 0.2 * s * (1 - c), titre: e * (1 - c * 0.6), yanma: 1.1 * gecis(0.35, 2, t), coz: c, dikey: -0.4 * c, poz: t > 0.3 ? 'yanik' : 'kisi' };
  } },
  // insan, maşa yedi: sendeler, gider ya da eşyanın arkasına yığılır
  yigil: { sure: 2.4, kal: true, f: (t, ev) => { const e = gecis(0.3, 0.42, t); const k = gecis(1.1, 2.3, t); return { ileri: -0.35 * e - (ev ? 0 : 3.2) * k, dikey: -(ev ? 1.7 : 0.2) * k, egil: 0.6 * e * (1 - k), kafa: -0.6 * e * (1 - 0.5 * k), titre: 0.3 * e * (1 - k), karart: ev ? 0 : 0.9 * k, poz: t > 0.3 ? 'irkil' : 'kisi' }; } },
  // karanlıkta biri tarafından kapıp çekilir
  cekil: { sure: 1.5, kal: true, f: (t) => { const e = gecis(0.1, 0.3, t); const k = gecis(0.75, 1.05, t); return { titre: e, egil: 0.35 * e, kafa: Math.sin(t * 22) * 0.18 * e, dikey: -0.25 * k, yan: 3.2 * k * k, ileri: -0.2 * e }; } },
  // yatağın üstüne eğilir
  egilbak: { sure: 2.2, kal: true, f: (t) => { const k = gecis(0, 1.9, t); return { egil: -0.6 * k, kafa: 0.42 * k + Math.sin(t * 38) * 0.03 * gecis(1.4, 2, t), titre: 0.25 * gecis(1.2, 2.2, t), dikey: -0.08 * k }; } },
  saldir: { sure: 0.4, kal: true, f: (t) => { const k = gecis(0, 0.3, t); return { egil: -0.6 - 0.2 * k, kafa: 0.42 * (1 - k), titre: 1, ileri: 0.7 * k, genis: 1 + 0.25 * k, dikey: -0.08 }; } },
  // cama ya da aralık kapıya yüklenir
  yuklen: { sure: 0.55, f: (t) => { const k = tepe(0, 0.12, 0.5, t); return { ileri: 0.28 * k, titre: k, kafa: 0.15 * k, egil: -0.25 * k }; } },
  // bakılan yaratık bir an kendini tutamaz
  segir: { sure: 0.5, f: (t) => { const e = tepe(0, 0.06, 0.45, t); return { kafa: 0.45 * e, titre: e, ileri: 0.05 * e }; } },
};

export function canlandir(m, h) {
  const u = { uSure: { value: 0 }, uH: { value: h }, uEgil: { value: 0 }, uKafa: { value: 0 }, uTitre: { value: 0 }, uYan: { value: 0 }, uCoz: { value: 0 }, uKarart: { value: 0 }, uFaz: { value: Math.random() * 9 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'uniform float uSure,uH,uEgil,uKafa,uTitre,uFaz;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float q = clamp(transformed.y / uH, 0., 1.);
        float nefes = sin(uSure * 1.5 + uFaz);
        transformed.x *= 1. + nefes * .007 * smoothstep(.45, .7, q) * (1. - smoothstep(.76, .84, q));
        transformed.y += nefes * .004 * smoothstep(.5, .8, q);
        float bas = smoothstep(.76, .86, q); float a = uKafa * bas; vec2 b = vec2(0., uH * .79); vec2 p = transformed.xy - b;
        transformed.xy = b + vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a));
        transformed.z -= uEgil * q * q * uH * .55; transformed.y -= abs(uEgil) * q * q * uH * .16;
        transformed.x += uTitre * q * (sin(uSure * 71. + q * 8.) * .016 + sin(uSure * 47. + q * 15.) * .012);
        transformed.y += uTitre * q * sin(uSure * 63. + q * 5.) * .007; }`);
    s.fragmentShader = `uniform float uSure,uYan,uCoz,uKarart,uH; float kor = 0.;
      float ha(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float gu(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(ha(i), ha(i+vec2(1,0)), f.x), mix(ha(i+vec2(0,1)), ha(i+vec2(1,1)), f.x), f.y); }
      float bu(vec2 p){ return gu(p) * .5 + gu(p * 2.1 + 7.) * .3 + gu(p * 4.3 + 3.) * .2; }\n` + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      if (uYan > 0. || uCoz > 0.) {
        vec2 p = vMapUv * vec2(6., 13.); float yuz = smoothstep(.2, .06, distance(vMapUv * vec2(.5, 1.), vec2(.25, .875))); // yüz en son tutuşur, çığlık görünsün
        float n = bu(p) * .8 + gu(p * .45 + 5.) * .35 + abs(vMapUv.y - .74) * .3 + yuz * .3;
        float w = uYan * .85; float yanik = 1. - smoothstep(w - .09, w, n); float kenar = smoothstep(w - .1, w - .02, n) * (1. - smoothstep(w - .03, w + .02, n));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .12 + .004, yanik * step(.001, uYan));
        kor = kenar * step(.001, uYan) * smoothstep(.25, .75, gu(p * 1.7 + uSure * 3.)) * 1.1;
        float c = bu(p * 1.3 + 11.) * .75 + vMapUv.y * .0 + .1; if (uCoz > 0.) { if (c < uCoz) discard; kor += (1. - smoothstep(uCoz, uCoz + .07, c)) * 1.6; }
      }
      diffuseColor.rgb *= 1. - uKarart;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(2.6, .62, .08) * kor;');
  };
  return u;
}

// Tuz taneleri ve korlar
export function parcacik(scene, n, renk, boy) {
  const p = new Float32Array(n * 3).fill(-99); const v = new Float32Array(n * 3); const omur = new Float32Array(n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const o = new THREE.Points(g, new THREE.PointsMaterial({ color: renk, size: boy, transparent: true, opacity: 0.95, depthWrite: false })); o.frustumCulled = false; scene.add(o);
  let s = 0;
  return {
    at(x, y, z, vx, vy, vz, sn) { const i = s++ % n; p.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); omur[i] = sn; },
    guncelle(dt, yer, surtunme = 0) {
      let canli = false; const k = Math.max(0, 1 - surtunme * dt);
      for (let i = 0; i < n; i++) {
        if (omur[i] <= 0) continue; canli = true; omur[i] -= dt; const j = i * 3;
        if (omur[i] <= 0) { p[j + 1] = -99; continue; }
        v[j] *= k; v[j + 2] *= k; v[j + 1] = v[j + 1] * k - yer * dt;
        p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      }
      if (canli || o.visible) g.attributes.position.needsUpdate = true; o.visible = canli;
    },
  };
}
