import test from 'node:test';
import assert from 'node:assert/strict';
import { yeniOyun, geceBaslat, karar, testYap, geceyiBitir, siradaki, disariAt, KAPASITE, ZORLUK } from '../src/sim.js';
import { SIGNS, generateVisitor } from '../src/gen.js';
import { rng } from '../src/rng.js';

test('aynı tohum aynı gece kuyruğunu üretir', () => {
  const a = yeniOyun(42, 'normal'); geceBaslat(a);
  const b = yeniOyun(42, 'normal'); geceBaslat(b);
  assert.deepEqual(a.kapi, b.kapi);
});

test('her gece en az bir yaratık var ve yaratıklar günün belirtisini taşır', () => {
  for (const z of Object.keys(ZORLUK)) {
    for (let seed = 1; seed <= 30; seed++) {
      const s = yeniOyun(seed, z); geceBaslat(s);
      const y = s.kapi.filter((v) => v.yaratik);
      assert.ok(y.length >= 1);
      for (const v of y) assert.ok(v.belirtiler.includes(s.gunBelirtisi));
      for (const v of s.kapi.filter((x) => !x.yaratik)) assert.equal(v.belirtiler.length, 0);
    }
  }
});

test('belirtiler ilgili testte görünür, insanlarda görünmez', () => {
  const s = yeniOyun(7, 'kolay'); geceBaslat(s); s.enerji = 99;
  for (const v of s.kapi) {
    for (const k of v.belirtiler) {
      const { test: t, sec } = SIGNS[k];
      testYap(s, v, t, sec);
    }
    if (!v.yaratik) {
      testYap(s, v, 'arac', 'ayna'); testYap(s, v, 'gorsel', 'golge');
      assert.ok(v.bulgular.every((b) => !/yansıması yok|gölgesi yok/.test(b.metin)));
    }
  }
});

test('enerji yetmezse test yapılmaz, tekrar bakmak bedava', () => {
  const s = yeniOyun(3, 'zor'); geceBaslat(s);
  const v = siradaki(s);
  s.enerji = 2;
  assert.ok(testYap(s, v, 'arac', 'isi').ok);
  assert.equal(s.enerji, 0);
  assert.equal(testYap(s, v, 'sorgu', 'yas').ok, false);
  assert.ok(testYap(s, v, 'arac', 'isi').bedava);
});

test('ev doluyken al reddedilir; dışarı atınca yer açılır', () => {
  const s = yeniOyun(5, 'normal'); geceBaslat(s);
  while (s.evdekiler.length < KAPASITE) s.evdekiler.push({ id: 900 + s.evdekiler.length, ad: 'X', bulgular: [], belirtiler: [] });
  assert.ok(karar(s, 'al').hata);
  assert.equal(s.sira, 0);
  assert.ok(disariAt(s, s.evdekiler[2].id).mesaj);
  assert.ok(karar(s, 'al').mesaj);
});

test('insanı göndermek terk sayısını artırır, yaratığı göndermek artırmaz', () => {
  const s = yeniOyun(11, 'normal'); geceBaslat(s);
  const n = s.kapi.length;
  for (let i = 0; i < n; i++) {
    const v = siradaki(s); const once = s.terk;
    karar(s, 'gonder');
    assert.equal(s.terk, once + (v.yaratik ? 0 : 1));
  }
});

const mk = (yaratik, id) => generateVisitor(rng(id), { id, yaratik });

test('ev doluyken insanı göndermek terk sayılmaz', () => {
  const s = yeniOyun(12, 'normal'); geceBaslat(s);
  s.kapi[0].yaratik = false;
  while (s.evdekiler.length < KAPASITE) s.evdekiler.push({ id: 800 + s.evdekiler.length, ad: 'X', bulgular: [], belirtiler: [] });
  karar(s, 'gonder');
  assert.equal(s.terk, 0);
});

test('içerideki yaratık gece sonunda birini öldürür veya dönüştürür', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = yeniOyun(seed, 'normal');
    s.evdekiler = [mk(true, 1), mk(false, 2), mk(false, 3), mk(false, 4)];
    geceyiBitir(s);
    assert.equal(s.evdekiler.filter((x) => !x.yaratik).length, 2);
  }
});

test('yaratıklar çoğunluğu ele geçirirse kötü son', () => {
  const s = yeniOyun(2, 'normal');
  s.evdekiler = [mk(true, 1), mk(true, 2), mk(true, 3), mk(false, 4), mk(false, 5), mk(false, 6), mk(false, 7)];
  assert.equal(geceyiBitir(s).bitti, 'kotu_ele');
});

test('hiç insan kalmadıysa oyuncu ölür', () => {
  const s = yeniOyun(2, 'normal');
  s.evdekiler = [mk(true, 1)];
  assert.equal(geceyiBitir(s).bitti, 'kotu_olum');
});

test('7. gece sonunda iyi veya nötr son belirlenir; öncesinde gün ilerler', () => {
  const s = yeniOyun(9, 'kolay');
  s.evdekiler = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, ad: 'A', yaratik: false, bulgular: [], belirtiler: [] }));
  s.gun = 3; geceBaslat(s);
  assert.equal(geceyiBitir(s).bitti, null);
  assert.equal(s.gun, 4);
  s.gun = 7; geceBaslat(s);
  assert.equal(geceyiBitir(s).bitti, 'iyi');
  s.terk = 9;
  s.gun = 7; geceBaslat(s);
  assert.equal(geceyiBitir(s).bitti, 'notr');
});
