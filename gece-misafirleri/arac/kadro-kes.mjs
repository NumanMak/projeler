// Yeşil fonlu kadro görsellerini kişilere ayırır: gorsel/kisi-*.webp ve gorsel/olcu.json
// Çalıştırma: npm i --no-save sharp, sonra node arac/kadro-kes.mjs
// Noktalar (g: göz arası, a: ağız, e: el) kaynak görseldeki piksel konumudur; yeni görsel koyunca bunları da güncelle.
import sharp from 'sharp'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const O = fileURLToPath(new URL('../gorsel/', import.meta.url));
const KADRO = [
  ['kadro1.jpg', [['meral', [211, 269], [211, 326], [358, 928]], ['cem', [694, 237], [694, 294], [896, 941]], ['lale', [1203, 298], [1203, 352], [1370, 960]], ['nobetci', [1677, 262], [1677, 320], [1843, 976]]]],
  ['kadro2.jpg', [['ekin', [304, 186], [304, 262], [470, 985]], ['suna', [925, 190], [925, 256], [1117, 985]], ['arda', [1568, 195], [1568, 268], [1773, 976]]]],
  // geçici: diğer oyunun kadrosu
  ['gecici2.jpg', [null, null, ['mert', [1196, 208], [1196, 268], [1360, 905]], ['sessiz', [1682, 265], [1680, 325], [1840, 935]]]],
  ['gecici3.jpg', [null, null, ['ayna', [1196, 235], [1196, 300], [1365, 930]], null]],
];
const olcu = {};
for (const [dosya, kisiler] of KADRO) {
  const { data: d, info: { width: W, height: h } } = await sharp(O + 'ham/' + dosya).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const A = new Uint8Array(W * h);
  for (let i = 0; i < W * h; i++) {
    const m = Math.max(d[i * 3], d[i * 3 + 2]); const g = d[i * 3 + 1];
    A[i] = Math.max(0, Math.min(255, 255 - (g - m - 28) * 3.2)); if (g > m) d[i * 3 + 1] = m;
  }
  const ara = []; let s = -1;
  for (let x = 0; x <= W; x++) {
    let n = 0; if (x < W) for (let y = 0; y < h; y++) if (A[y * W + x] > 128) n++;
    if (n > 6 && s < 0) s = x; if (n <= 6 && s >= 0) { if (x - s > 150) ara.push([s, x]); s = -1; }
  }
  if (ara.length !== kisiler.length) throw new Error(`${dosya}: ${kisiler.length} kişi bekleniyordu, ${ara.length} bulundu`);
  for (const [n, k] of kisiler.entries()) {
    if (!k) continue;
    const [id, ...nokta] = k; const [x0, x1] = ara[n]; const w = x1 - x0; let y0 = 0;
    for (; y0 < h; y0++) { let c = 0; for (let x = x0; x < x1; x++) if (A[y0 * W + x] > 128) c++; if (c > 8) break; }
    y0 = Math.max(0, y0 - 2); const hh = h - y0; const buf = Buffer.alloc(w * hh * 4);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const i = (y + y0) * W + x + x0; const o = (y * w + x) * 4; let a = A[i];
      if (x > 0 && x < w - 1 && y > 0 && y < hh - 1) a = Math.min(a, (A[i - 1] + A[i + 1] + A[i - W] + A[i + W]) / 4 + 30);
      buf[o] = d[i * 3]; buf[o + 1] = d[i * 3 + 1]; buf[o + 2] = d[i * 3 + 2]; buf[o + 3] = Math.min(255, a);
    }
    // iki kat büyüt: yakın planda pikseller görünmesin
    await sharp(buf, { raw: { width: w, height: hh, channels: 4 } }).resize({ width: w * 2, kernel: 'lanczos3' }).sharpen({ sigma: 1.2 }).webp({ quality: 86, alphaQuality: 95 }).toFile(O + `kisi-${id}.webp`);
    const [goz, dis, el] = nokta.map(([x, y]) => [+((x - x0) / w).toFixed(3), +(1 - (y - y0) / hh).toFixed(3)]);
    olcu[id] = { oran: +(w / hh).toFixed(4), goz, dis, el };
  }
}
fs.writeFileSync(O + 'olcu.json', JSON.stringify(olcu, null, 1)); console.log(olcu);
