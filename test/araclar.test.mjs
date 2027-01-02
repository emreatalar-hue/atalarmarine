import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { aku, gunesPaneli, kablo, KESIT, sayi, usturmaca, uygunlar, zehirliBoya, zincirBoyu } from '../lib/arac-hesap.js';
import { ARACLAR, aracKategori } from '../lib/araclar.js';
import { META_MAX } from '../lib/seo.js';

const yakin = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} ≈ ${b}`);

test('zincir boyu: 5 m derinlik + 1 m baş → 30 / 42 / 60 m', () => {
  assert.deepEqual([5, 7, 10].map((kat) => zincirBoyu({ derinlik: 5, bas: 1, kat }).boy), [30, 42, 60]);
  assert.equal(zincirBoyu({ derinlik: 5, bas: 1, kat: 7, tekne: 9 }).yaricap, 51);
  assert.equal(zincirBoyu({ derinlik: 5, bas: 1, kat: 7, cap: 8 }).agir, true);
});
test('usturmaça: blogdaki örnekler (açık yer) ve korunaklı yer', () => {
  for (const [boy, cap] of [[6.5, 15], [8, 18.4], [9, 20.7], [12, 27.6]]) yakin(usturmaca({ boy, acik: true }).cap, cap, 0.1);
  assert.equal(usturmaca({ boy: 6.5, acik: true }).borda, 4);
  assert.equal(usturmaca({ boy: 12, acik: true }).borda, 5);
  assert.equal(usturmaca({ boy: 9, acik: true, iki: true }).toplam, 8);
  assert.equal(usturmaca({ boy: 5 }).borda, 3);
});
test('zehirli boya: üç örnek tekne', () => {
  yakin(zehirliBoya({ tip: 'motorlu', boy: 7.5, en: 2.5 }).litre, 5.5, 0.1);
  yakin(zehirliBoya({ tip: 'salma', boy: 9, en: 3.3, cekim: 1.8 }).yuzey, 23, 0.1);
  yakin(zehirliBoya({ tip: 'salma', boy: 9, en: 3.3, cekim: 1.8 }).litre, 7.7, 0.1);
  yakin(zehirliBoya({ tip: 'motorlu', boy: 12, en: 4 }).litre, 13.2, 0.1);
});
test('akü: 730 Wh, 61 Ah; 2 günde AGM ~245, lityum ~155 Ah', () => {
  const cihazlar = [[45, 12], [10, 5], [60, 0.5], [3, 10], [20, 4]].map(([w, saat]) => ({ w, saat }));
  const r = aku({ cihazlar, gun: 2 });
  assert.equal(r.wh, 730);
  yakin(r.gunluk, 61, 0.5);
  yakin(r.kapasite, 245, 3);
  yakin(aku({ cihazlar, gun: 2, lityum: true }).kapasite, 155, 4);
});
test('güneş paneli: 45 Ah → Ağustos 119 / 179 W, Ekim gölgeli 273 W', () => {
  yakin(gunesPaneli({ ah: 45, ay: 'Ağustos' }).watt, 119, 1);
  yakin(gunesPaneli({ ah: 45, ay: 'Ağustos', golge: true }).watt, 179, 1);
  yakin(gunesPaneli({ ah: 45, ay: 'Ekim', golge: true }).watt, 273, 1);
});
test('kablo: kayıp blogdakiyle aynı, akım sınırı ve sigorta güvenli', () => {
  const r = kablo({ akim: 50, mesafe: 5, kayip: 5 });
  assert.equal(r.kesit, 16);
  yakin(r.dusum, 0.55, 0.01);
  assert.equal(kablo({ akim: 50, mesafe: 0.5, kayip: 10 }).kesit, 10); // ısınma belirler
  assert.equal(kablo({ akim: 50, mesafe: 0.5, kayip: 10, makine: true }).kesit, 16);
  assert.equal(kablo({ akim: 200, mesafe: 50 }).neden, 'kayip');
  assert.equal(kablo({ akim: 190, mesafe: 1, makine: true }).neden, 'akim');
  for (let akim = 0.5; akim <= 250; akim += 0.5) for (const makine of [false, true]) for (const mesafe of [0.2, 5, 20]) {
    const k = kablo({ akim, mesafe, makine });
    if (!k.kesit) continue;
    assert.ok(k.sigorta >= akim && k.sigorta <= k.sinir && k.yuzde <= 3.0001, `${akim} A`);
  }
  assert.ok(KESIT.every(([mm, a], i) => !i || (mm > KESIT[i - 1][0] && a > KESIT[i - 1][1])));
});
test('sayı okuma ve ürün seçimi', () => {
  assert.equal(sayi('7,5', 1, 10), 7.5);
  assert.equal(sayi('7.5', 1, 10), 7.5);
  assert.equal(sayi('1.500', 0, 5000), 1500);
  assert.equal(sayi('1.500,5', 0, 5000), 1500.5);
  assert.equal(sayi('1.500', 1, 10), null);
  assert.equal(sayi('0.125', 0, 5000), 0.125);
  for (const x of ['', 'abc', '-1', '11', '1,2,3', '1e5']) assert.equal(sayi(x, 1, 10), null);
  const u = [100, 200, 300].map((deger) => ({ deger, brand: 'A', price: deger }));
  assert.deepEqual(uygunlar(u, 150, { coklu: 4 }).map((x) => [x.deger, x.adet]), [[200, 1], [100, 2]]);
  assert.deepEqual(uygunlar(u, 150).map((x) => x.deger), [200, 300]);
  assert.deepEqual(uygunlar(u, 5000), []);
  assert.equal(uygunlar(u, 203)[0].deger, 300);
});
test('araç metinleri: yazı ve görsel var, açıklama sınırda, uzun tire yok', () => {
  for (const a of ARACLAR) {
    assert.ok(existsSync(new URL(`../data/blog/${a.yazi}.json`, import.meta.url)), a.yazi);
    assert.ok(existsSync(new URL(`../public/ana/${a.gorsel}-320.webp`, import.meta.url)), a.gorsel);
    assert.ok(a.aciklama.length <= META_MAX, `${a.slug} ${a.aciklama.length}`);
  }
  for (const f of ['lib/araclar.js', 'components/Arac.js', 'app/araclar/page.js']) assert.ok(!readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').includes('—'), f);
  assert.equal(aracKategori('aku-gunes-enerjisi').length, 2);
  assert.deepEqual(aracKategori('aku-gunes-enerjisi', 'gunes-paneli').map((a) => a.slug), ['gunes-paneli']);
});
