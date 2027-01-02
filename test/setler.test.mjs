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
test('set kargosu: ana parçalar birlikteyse set parçalarına tek ücret; eksikse, sete ait olmayan üründe ve stok dışında olağan kural', async () => {
  const { shippingFor, shippingSplit } = await import('../lib/shipping.js');
  const { sepetSetleri } = await import('../lib/setler.js');
  const L = (...x) => x.map(([sku, price, inStock]) => ({ sku, price, qty: 1, inStock }));
  const bag = L(['3329168', 1495], ['0636443', 1495], ['0213149', 895]);
  const s = shippingFor([...bag, ...L(['BASKA', 200])]);
  assert.deepEqual(s.lines.map((l) => l.fee), [300, 0, 0, 300]);
  assert.deepEqual([s.total, s.count, s.sets], [600, 2, 1]);
  assert.equal(shippingFor(bag.slice(1)).total, 600); // ana parça (usturmaça) yok
  assert.equal(shippingFor([{ ...bag[0], inStock: false }, ...bag.slice(1)]).total, 600);
  assert.equal(shippingFor(L(['3329168', 1495], ['0743014', 2795])).total, 300); // yedek aday; halat zaten ücretsiz
  assert.deepEqual(shippingSplit(bag, 300), { lineFees: 300, autoFee: 0, autoLines: 0, set: true });
  assert.equal(shippingSplit(bag, 900), null); // kuraldan önceki sipariş: tek "Kargo" satırı
  // Her sette, her aday birleşimi: set sayfasındaki toplam sepetle aynı; ürün tek sete ait.
  const hepsi = SETLER.flatMap((x) => x.parcalar.flatMap((p) => p.adaylar));
  assert.equal(new Set(hepsi).size, hepsi.length);
  for (const x of SETLER) {
    const fiyat = (k, i) => (i % 2 ? 900 : 2000);
    const parca = x.parcalar.map((p, i) => ({ adet: p.adet, ana: p.zorunlu, urun: { sku: p.adaylar.at(-1), price: fiyat(p, i), kargo: i % 2 ? 300 : 0 } }));
    for (let m = 1; m < 2 ** parca.length; m++) {
      const sec = parca.filter((_, i) => m & (1 << i));
      const tam = parca.every((p, i) => !p.ana || m & (1 << i));
      assert.equal(setToplam(sec, tam).kargo, shippingFor(sec.map((p) => ({ sku: p.urun.sku, price: p.urun.price }))).total, `${x.slug} ${m}`);
    }
  }
  assert.equal(sepetSetleri([]).size, 0);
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
