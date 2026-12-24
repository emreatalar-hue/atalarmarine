import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMagaza, fetchMagaza, applyMagaza, pagePrice } from '../lib/sync/magaza.js';
import { roundRetail } from '../lib/sync/sualti.js';
import { MAGAZA_KOD } from '../lib/magaza-kod.js';
import { shownCode } from '../lib/quote-only.js';
import { confirmDelivery, excludedNote, excludedShort, infoLink } from '../lib/marka-bilgi.js';
import { magazaExtras } from '../lib/sync/magaza-ek.js';
import { buildFacets } from '../lib/spec-badges.js';
import { isProxyableRemote } from '../lib/img-src.js';
import { readFileSync } from 'node:fs';

const urun = (code, fiyat, ind, pb, stok, n = 1) => `<urun><stok_kodu><![CDATA[${code}]]></stok_kodu><fiyat>${fiyat}</fiyat><indirimli_fiyat>${ind}</indirimli_fiyat><pb>${pb}</pb><kdv>20</kdv><stok>${stok}</stok><durum>${n}</durum><url>https://magaza.atalarmakina.com/${code}</url></urun>`;
const ALL = Object.values(MAGAZA_KOD);
const xml = `<urunler>${ALL.map((c) => (c === 'ATALAR119' ? urun(c, '1.250,00', '1.100,00', 'EUR', 41) : c === 'Asiwo-Mako-s' ? urun(c, '11.250,00', '0,00', 'TL', 9) : urun(c, '1.000,00', '0,00', 'EUR', 0))).join('')}${urun('BASKA', '1,00', '0,00', 'TL', 5)}</urunler>`;

test('mağaza: indirimli fiyat, KDV, mağaza kuru, stok; yuvarlama ve kod', async () => {
  const map = parseMagaza(xml);
  assert.equal(map.size, ALL.length);
  assert.equal(map.get('ATALAR119').fx, 1100);
  const kur = 55.0325;
  const fetchImpl = async (u) => ({ ok: true, text: async () => (String(u).includes('xml-bayi') ? xml : `{"price": "${(1000 * 1.2 * kur).toFixed(2)}"}`) });
  // ATALAR119 sayfası da aynı sahte fiyatı verir: farklı kur üretir, iki sayfanın uyuşması beklenir.
  const m = await fetchMagaza({ fetchImpl });
  assert.equal(m.get('ATALAR119').price, Math.round(1100 * 1.2 * kur * 100) / 100);
  assert.deepEqual(m.get('Asiwo-Mako-s'), { price: 13500, inStock: true });
  const items = applyMagaza([{ sku: 'SASNavbow02', price: 1, inStock: false }, { sku: 'SAChagul01', price: 1, inStock: true }, { sku: 'manta-s-mavi', price: 33995, inStock: false }], m, roundRetail);
  assert.deepEqual(items.map((i) => [i.price, i.inStock]), [[72995, true], [66995, false], [33995, false]]);
  assert.equal(pagePrice('x'), 0);
  assert.equal(shownCode({ sku: 'SASNavbow02', source: 'su' }), 'ATALAR119');
  assert.equal(shownCode({ sku: 'manta-s-mavi', source: 'su' }), 'manta-s-mavi');
});

test('mağaza: liste eksikse ya da kur okunamazsa hata (ürünlere dokunulmaz)', async () => {
  await assert.rejects(fetchMagaza({ fetchImpl: async () => ({ ok: true, text: async () => '<urunler></urunler>' }) }), /yalnız 0 ürün/);
  await assert.rejects(fetchMagaza({ fetchImpl: async (u) => ({ ok: true, text: async () => (String(u).includes('xml-bayi') ? xml : '') }) }), /EUR kuru okunamadı/);
});

test('üretici bilgi bağlantısı', () => {
  assert.equal(infoLink({ brand: 'Sublue', name: 'Sublue WhiteShark MixPro Batarya' }).href, 'https://sublue.com.tr/whiteshark-mixpro/');
  assert.equal(infoLink({ brand: 'ePropulsion', name: 'ePropulsion Spirit 2 Uzun Şaft Elektrikli Dıştan Takma Motor 2 kW' }).href, 'https://epropulsionmotor.com/urun/spirit-2');
  assert.equal(infoLink({ brand: 'Suex', name: 'Suex XK' }), null);
});

test('yalnız mağazada satılan ePropulsion X serisi: kod, fotoğraf, metin, teknik değer ve bilgi bağlantısı', () => {
  const [specs, texts] = ['ozellik', 'urun-metin'].map((d) => JSON.parse(readFileSync(new URL(`../data/${d}/su.json`, import.meta.url), 'utf8')));
  const items = magazaExtras();
  assert.deepEqual(items.map((i) => i.sku), ['ATALARX12', 'ATALARX20', 'ATALARX40']);
  for (const it of items) {
    assert.equal(MAGAZA_KOD[it.sku], it.sku);
    assert.ok(it.images.length >= 3 && it.images.every(isProxyableRemote));
    assert.ok(specs[it.sku]['Güç'] && /ayrı/.test(texts[it.sku].short), 'bataryanın ayrı olduğu yazar');
    assert.equal(infoLink(it).href, it.url);
    assert.ok(confirmDelivery(it));
    assert.match(excludedNote(it), /^Batarya.*dahil değildir/);
    assert.match(excludedShort({ name: it.name, attrs: { 'Güç': [specs[it.sku]['Güç']] } }), /^\d+ kW, batarya ayrı$/);
  }
  const spirit = { brand: 'ePropulsion', name: 'ePropulsion Spirit 2 Uzun Şaft' };
  assert.deepEqual([confirmDelivery(spirit), excludedNote(spirit), excludedShort(spirit)], [false, '', '']);
  const out = applyMagaza(items, new Map([['ATALARX12', { price: 715422.28, inStock: true }]]), roundRetail);
  assert.deepEqual(out.map((i) => [i.price, i.inStock]), [[715995, true], [0, false], [0, false]]);
});

test('X serisi şaft süzgeci: ürünün bütün şaft seçenekleri', () => {
  const specs = JSON.parse(readFileSync(new URL('../data/ozellik/su.json', import.meta.url), 'utf8'));
  const rows = ['ATALARX12', 'ATALARX20', 'ATALARX40'].map((k) => ({ id: k, family: k, attrs: specs[k] }));
  const f = buildFacets([...rows, { id: 'k', family: 'k', attrs: { 'Şaft boyu': 'Kısa (62,5 cm)' } }], 20).find((x) => x.name === 'Şaft boyu');
  assert.deepEqual(rows.map((r) => [...f.by.get(r.id)].sort()), [['kisa-s', 'uzun-l'], ['ekstra-uzun-x', 'uzun-l'], ['ekstra-uzun-x', 'uzun-l']]);
});
