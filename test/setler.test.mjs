import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SETLER, setKur, setToplam } from '../lib/setler.js';
import { aracBul } from '../lib/araclar.js';
import { hatalar, temizle } from '../lib/teknem.js';
import { META_MAX } from '../lib/seo.js';

const urun = (sku, o = {}) => [sku, { sku, price: 100, max: 200, kargo: 300, kg: 0, ...o }];
test('set: stoktaki ilk aday, zorunlu parça yoksa set yok, seçmeli parça düşer', () => {
  const set = { slug: 'x', parcalar: [{ ad: 'A', adet: 2, adaylar: ['a1', 'a2'], zorunlu: true }, { ad: 'B', adet: 1, adaylar: ['b'] }] };
  assert.deepEqual(setKur(set, new Map([urun('a2')])).parcalar.map((p) => p.urun.sku), ['a2']);
  assert.equal(setKur(set, new Map([urun('b')])), null);
  assert.equal(setKur(set, new Map([urun('a1', { max: 1 })])), null); // istenen adet satılamıyor
  const t = setToplam([{ urun: urun('a', { price: 99.95, kg: 1.5 })[1], adet: 3 }, { urun: urun('b', { kargo: 0 })[1], adet: 1 }]);
  assert.deepEqual(t, { ara: 399.85, kargo: 300, kg: 4.5 }); // kargo satır başına bir kez
});
test('set metinleri: açıklama sınırda, uzun tire yok, araç var', () => {
  for (const s of SETLER) {
    assert.ok(s.aciklama.length <= META_MAX, `${s.slug} ${s.aciklama.length}`);
    assert.ok(!s.arac || aracBul(s.arac), s.slug);
    const k = s.parcalar.flatMap((p) => p.adaylar);
    assert.equal(new Set(k).size, k.length, s.slug);
  }
  for (const f of ['lib/setler.js', 'components/SetSepet.js', 'components/TeknemForm.js', 'app/teknem/page.js', 'app/setler/page.js', 'app/yeni-ve-firsatlar/page.js']) assert.ok(!readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').includes('—'), f);
});
test('teknem: geçersiz kayıt atılır, sayı gidip gelince değişmez', () => {
  assert.equal(temizle(null), null);
  assert.equal(temizle({ boy: '99' }), null);
  const t = temizle({ ad: '  Mavi   Ay ', tip: 'salma', boy: '9,525', en: '3.3', suhatti: '8,2', cekim: 'x', motor: 'Yamaha', volt: '24', zincir: '8', kotu: 1 });
  assert.deepEqual(t, { ad: 'Mavi Ay', tip: 'salma', motor: 'Yamaha', volt: '24', zincir: '8', boy: 9.525, en: 3.3, suhatti: 8.2, cekim: null });
  assert.deepEqual(temizle(JSON.parse(JSON.stringify(t))), t);
  assert.deepEqual(hatalar({ boy: '9', en: '50', cekim: '', tip: 'motorlu', suhatti: '99' }), ['en']);
  assert.equal(temizle({ boy: '7', tip: '__proto__', motor: 'X' }).tip, 'motorlu');
});
