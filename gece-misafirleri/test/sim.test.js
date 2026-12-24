import test from 'node:test';
import assert from 'node:assert/strict';
import * as Sim from '../src/sim.js';
import { KADRO } from '../src/veri.js';

function oyna(sec) {
  const s = Sim.yeniOyun(); const gelen = [];
  while (!s.son) {
    let k;
    while (!s.son && (k = Sim.siradaki(s))) { gelen.push(k.id); Sim.karar(s, k.id, sec(k)); }
    if (s.son) break;
    Sim.sabah(s); Sim.ara(s); Sim.gunuBitir(s);
  }
  return { s, gelen };
}
test('on kişi beş gecede birer kez gelir ve doğru oynayan şafağı görür', () => {
  for (let i = 0; i < 200; i++) {
    const { s, gelen } = oyna((k) => (k.insan ? 'al' : 'kov'));
    assert.equal(s.son, 'safak'); assert.equal(new Set(gelen).size, KADRO.length); assert.equal(s.can, 3);
  }
});
test('herkesi içeri almak ya da vurmak öldürür', () => {
  assert.equal(oyna(() => 'al').s.son, 'yalnizlik');
  assert.equal(oyna(() => 'vur').s.son, 'yalnizlik');
});
test('kimseyi almayan erzaksız kalır', () => {
  for (let i = 0; i < 50; i++) assert.notEqual(oyna(() => 'kov').s.son, 'safak');
});
test('dolap günde bir kez aranır, ilaç canı en fazla üçe çıkarır', () => {
  const s = Sim.yeniOyun(); assert.ok(Sim.ara(s)); assert.equal(Sim.ara(s), null);
  assert.equal(Sim.sar(s), false); s.can = 2; assert.equal(Sim.sar(s), true); assert.equal(s.can, 3);
});
