import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/sim.js';
import { rng } from '../src/rng.js';
import { KADRO, BELIRTI, YIL } from '../src/veri.js';

const k = (id, yaratik) => ({ ...S.kisiUret(rng(5), id, yaratik), yeni: false });

test('yaratıkta en az iki, insanda en çok bir belirti olur', () => {
  for (const zorluk of Object.keys(S.ZORLUK)) for (let i = 0; i < 300; i++) {
    const g = Object.keys(BELIRTI)[i % 8];
    const y = S.kisiUret(rng(i), 'elif', true, { zorluk, gunun: g });
    assert.ok(y.belirtiler.length >= 2);
    assert.equal(new Set(y.belirtiler).size, y.belirtiler.length);
    assert.ok(S.kisiUret(rng(i), 'elif', false, { zorluk }).belirtiler.length <= 1);
  }
});

test('yakın planı olmayan karakterde görsel belirti çıkmaz, test de açılmaz', () => {
  for (let i = 0; i < 300; i++) {
    const y = S.kisiUret(rng(i), 'elif', true, { gunun: 'dis', yakin: false });
    assert.ok(y.belirtiler.length >= 2 && !y.belirtiler.some((b) => ['dis', 'goz', 'el'].includes(b)));
    assert.equal(S.testAc({ enerji: 5, ev: [] }, y, 'dis').ok, false);
  }
});

test('ölçümler belirtiyle tutarlıdır', () => {
  for (let i = 0; i < 400; i++) {
    const x = S.kisiUret(rng(i), 'riza', i % 2 === 0);
    const has = (b) => x.belirtiler.includes(b);
    assert.equal(x.isi < 35, has('isi'));
    assert.equal(x.kalp.bozuk, has('kalp'));
    const d = x.kimlik;
    const uyumsuz = d.foto !== 'riza' || d.dogum !== YIL - KADRO.riza.yas || d.memleket !== KADRO.riza.memleket;
    assert.equal(uyumsuz, has('kimlik'));
  }
});

test('memleketler birbirinden farklıdır, yoksa sahte kimlik ayırt edilemez', () => {
  const m = Object.values(KADRO).map((x) => x.memleket);
  assert.equal(new Set(m).size, m.length);
});

test('ilk gece bir insan bir yaratık gelir; aynı tohum aynı geceyi verir', () => {
  for (let i = 1; i < 60; i++) {
    const a = S.yeniOyun(i); S.geceBaslat(a);
    const b = S.yeniOyun(i); S.geceBaslat(b);
    assert.deepEqual(a, b);
    assert.equal(a.kapi.filter((x) => x.yaratik).length, 1);
  }
});

test('enerji düşer, bitince test açılmaz, eski test bedavadır; hemşire ölçümü bedava yapar', () => {
  const s = S.yeniOyun(3); S.geceBaslat(s);
  const x = S.siradaki(s);
  s.enerji = 1;
  assert.ok(S.testAc(s, x, 'dis').ok);
  assert.equal(s.enerji, 0);
  assert.equal(S.testAc(s, x, 'goz').ok, false);
  assert.ok(S.testAc(s, x, 'dis').bedava);
  s.ev = [k('nermin', false)];
  assert.ok(S.testAc(s, x, 'isi').ok);
});

test('kapasite dolunca alınmaz', () => {
  const s = S.yeniOyun(4); S.geceBaslat(s);
  s.ev = ['a', 'b', 'c', 'd', 'e'].map(() => k('elif', false));
  assert.ok(S.karar(s, true).hata);
  assert.equal(s.sira, 0);
  assert.ok(S.karar(s, false).ok);
});

test('savunma yetmezse can gider, bekçi iki kişi sayılır', () => {
  const s = S.yeniOyun(4); s.gun = 4;
  s.ev = [k('elif', false)];
  assert.equal(S.geceBitir(s).canKaybi, 1);
  s.gun = 4; s.ev = [k('baran', false)];
  assert.equal(S.geceBitir(s).canKaybi, 0);
});

test('yaratık bir insanı öldürür; insan yoksa sana saldırır', () => {
  const s = S.yeniOyun(4);
  s.ev = [k('elif', true), k('riza', false), k('cemal', false)];
  S.geceBitir(s);
  assert.equal(s.ev.length, 2);
  assert.equal(s.oluler.length, 1);
  s.ev = [k('elif', true)]; s.gun = 1;
  assert.equal(S.geceBitir(s).saldiran, 'elif');
});

test('sonlar', () => {
  const son = (ev, can = 3) => { const s = S.yeniOyun(4); s.gun = 7; s.ev = ev; s.can = can; return S.geceBitir(s).bitti; };
  assert.equal(son([k('elif', false), k('riza', false), k('cemal', false)]), 'iyi');
  assert.equal(son([k('baran', false)]), 'buruk');
  assert.equal(son([]), 'yalniz');
  assert.equal(son([], 1), 'olum');
  assert.equal(son([k('elif', true), k('riza', false), k('cemal', false), k('selin', false)]), 'sizdi');
  assert.equal(son([k('elif', true), k('riza', true), k('cemal', true), k('selin', false)]), 'ele');
});

test('tuz yaratığı kaçırır, insana dokunmaz, sayılıdır', () => {
  const s = S.yeniOyun(4); S.geceBaslat(s);
  s.kapi = [k('elif', true), k('riza', false)]; s.tuz = 2;
  assert.equal(S.tuzAt(s, S.siradaki(s)).yaratik, true);
  assert.equal(s.sira, 1);
  assert.ok(s.gidenler.some((x) => x.id === 'elif'));
  assert.equal(S.tuzAt(s, S.siradaki(s)).yaratik, false);
  assert.equal(s.sira, 1);
  assert.equal(s.tuz, 0);
  assert.ok(S.tuzAt(s, k('cemal', true)).hata);
});

test('maşa yaratığı bitirir; insana vurmak o gece gereken savunmayı artırır', () => {
  const s = S.yeniOyun(4); S.geceBaslat(s);
  s.kapi = [k('elif', true)]; const once = s.gidenler.length;
  S.masaVur(s, S.siradaki(s));
  assert.equal(s.gidenler.length, once);
  assert.equal(S.gereken(s), S.GEREKEN[0]);
  s.ev = [k('riza', false)];
  S.masaVur(s, s.ev[0]);
  assert.equal(s.ev.length, 0);
  assert.equal(S.gereken(s), S.GEREKEN[0] + 1);
  assert.equal(S.geceBitir(s).canKaybi, 1);
  assert.equal(s.ses, 0);
});

// Stratejilerin sonucu: dikkatli oyuncu kazanabilmeli, rastgele oynayan çoğunlukla kaybetmeli.
const DORT = ['hikmet', 'nermin', 'cemal', 'elif'];
function oyna(seed, zorluk, sec) {
  const s = S.yeniOyun(seed, zorluk, seed % 2 ? DORT : undefined);
  while (!s.bitti) {
    S.geceBaslat(s);
    while (S.siradaki(s)) { const x = S.siradaki(s); if (S.karar(s, sec(s, x)).hata) S.karar(s, false); }
    S.geceBitir(s);
  }
  return s.bitti;
}
test('denge: dikkat ödüllendirilir', () => {
  const say = (z, f) => { let n = 0; for (let i = 0; i < 400; i++) if (oyna(i, z, f) === 'iyi') n++; return n / 400; };
  const dikkatli = (s, x) => {
    let g = ['nefes', 'hikaye'].filter((b) => x.belirtiler.includes(b)).length;
    const sira = [s.haber.soylenen, ...S.TEST.filter((t) => t !== s.haber.soylenen)].filter((t) => S.TEST.includes(t));
    const kalan = s.kapi.length - s.sira;
    let hak = Math.floor(s.enerji / kalan);
    for (const t of sira) { if (g >= 2 || hak-- <= 0) break; if (S.testAc(s, x, t).ok && x.belirtiler.includes(t)) g++; }
    return g === 0;
  };
  const o = {};
  for (const z of Object.keys(S.ZORLUK)) o[z] = [say(z, dikkatli), say(z, (s, x) => (x.id.length * s.seed) % 2 === 0), say(z, () => true)];
  console.log('iyi son oranı [dikkatli, rastgele, herkesi al]:', JSON.stringify(o));
  assert.ok(o.normal[0] > 0.3 && o.normal[1] < 0.25 && o.normal[2] < 0.1);
});
