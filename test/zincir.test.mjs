import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { zincirKg, agirZincir, farkYazilir, ZINCIR_KG_SINIR } from '../lib/zincir.js';
import { orderDocs } from '../lib/legal-docs.js';

const m = { 'Satış birimi': ['1 metre'] };

test('zincir ağırlığı: metre ağırlığı, çap, bakla adımı ya da kg birimi; zincir olmayan ürün sayılmaz', () => {
  assert.equal(zincirKg({ sku: 'a', name: 'Osculati Zincir - Ø (mm) 12', attrs: { ...m, 'Kg/m': ['3,35'] } }), 3.35);
  assert.equal(zincirKg({ sku: 'a', name: 'Paslanmaz Çelik Zincir, 10 mm', attrs: { ...m, 'Çap': ['10 mm'] } }), 2.35);
  assert.equal(zincirKg({ sku: '0136708', name: 'Osculati Zincir, kalibre', attrs: { ...m, 'P (mm)': ['24'] } }), 1.4);
  assert.equal(zincirKg({ sku: '0136713', name: 'Osculati Zincir, kalibre', attrs: m }), 3.8);
  assert.equal(zincirKg({ sku: 'a', name: 'Zincir, kalibre, galvanizli', attrs: { 'Satış birimi': ['1 kg'] } }), 1);
  assert.equal(zincirKg({ sku: 'a', name: 'Zincir Kilidi, 10 mm', attrs: { 'Çap': ['10 mm'] } }), 0);
  assert.equal(zincirKg({ sku: 'a', name: 'Polyester Halat, 10 mm', attrs: { ...m, 'Çap': ['10 mm'] } }), 0);
});

test(`ağır zincir: toplam ${ZINCIR_KG_SINIR} kg'ı aşınca kargo teklifle; stokta olmayan satır sayılmaz`, () => {
  assert.deepEqual(agirZincir([{ kg: 1, qty: 30, inStock: true }]), { kg: 30, teklif: false });
  assert.deepEqual(agirZincir([{ kg: 1, qty: 20, inStock: true }, { kg: 2.35, qty: 5, inStock: true }]), { kg: 32, teklif: true });
  assert.deepEqual(agirZincir([{ kg: 3.35, qty: 9, inStock: true }]), { kg: 31, teklif: true });
  assert.deepEqual(agirZincir([{ kg: 3.35, qty: 100, inStock: false }, { qty: 3, inStock: true }]), { kg: 0, teklif: false });
});

test('katalogdaki metreyle satılan her zincirin ağırlığı bulunur', async () => {
  const urun = JSON.parse(await readFile(new URL('../data/deka-urun.json', import.meta.url), 'utf8'));
  const list = Object.entries(urun).filter(([, p]) => p.ozellik?.['Satış birimi'] && /zincir/i.test(p.ad));
  assert.ok(list.length >= 7);
  for (const [sku, p] of list) assert.ok(zincirKg({ sku, name: p.ad, attrs: p.ozellik }) > 0, sku);
});

test('sözleşme: miktar birimiyle yazar', () => {
  const line = { sku: 'K', price: 10, shippingFee: 300 };
  const d = orderDocs({ seller: {}, payDays: 3, order: { method: 'havale', customer: {}, lines: [{ ...line, name: 'Halat', qty: 45, birim: 'metre' }, { ...line, name: 'Zincir', qty: 20, birim: 'kg' }, { ...line, name: 'Kilit', qty: 2 }], subtotal: 1, discount: 0, shipping: 900, total: 901 } });
  for (const h of [d.preInfo, d.contract]) for (const t of ['>Miktar<', '>45 metre<', '>20 kg<', '>2 adet<']) assert.ok(h.includes(t), t);
});

test('sunucu: ağır zincirde sipariş açılmaz; sepet ve ödeme sayfası da durdurur', async () => {
  const shop = await readFile(new URL('../lib/shop.js', import.meta.url), 'utf8');
  assert.match(shop, /if \(q\.zincir\.teklif\) return \{ error: AGIR_ZINCIR_HATA/);
  const cart = await readFile(new URL('../components/Cart.js', import.meta.url), 'utf8');
  assert.equal(cart.match(/: teklif \? <ZincirTeklif|if \(q\.zincir\?\.teklif\)/g).length, 3);
});

test('marintek birimleri: yalnız metre, kg ya da boş; tek parça ve rulo ürünlerde boş (kaynaktaki "/ Metre" kullanılmaz)', async () => {
  const d = JSON.parse(await readFile(new URL('../data/marintek-birim.json', import.meta.url), 'utf8'));
  for (const [k, v] of Object.entries(d)) assert.ok(['', '1 metre', '1 kg'].includes(v), k);
  for (const k of ['4592866', '4436564', '4436514', '4466302', '4466304', '4466306']) assert.equal(d[k], '', k);
  assert.equal(d['0136722'], '1 kg');
  const apply = await readFile(new URL('../lib/sync/marintek-apply.js', import.meta.url), 'utf8');
  assert.match(apply, /Object\.hasOwn\(BIRIM, x\.sku\) \? BIRIM\[x\.sku\] : v\.birim/);
});

test('fiyat farkı yalnız aynı birimle satılan ürünler arasında yazılır', () => {
  const kg = { name: 'Zincir, kalibre, galvanizli', attrs: { 'Satış birimi': ['1 kg'] } };
  const metre = { name: 'Paslanmaz Çelik Zincir, 3 mm', attrs: m };
  const bos = { name: 'Force Kalibreli Baklalı Galvaniz Zincir, DIN 766, Ø8 mm', attrs: {} };
  const irgat = { name: 'Bada C1512C Tamburlu Irgat, 12 V, 1.500 W, 8 mm Zincir', attrs: {} };
  const stoper = { name: 'Lüks Tip Zincir Stoperi, 5-6 mm Zincir, 60 x 66 mm', attrs: {} };
  const kilit = { name: 'Zincir Kilidi, 8 mm', attrs: {} };
  assert.deepEqual([farkYazilir(kg, metre), farkYazilir(kg, kg), farkYazilir(metre, metre), farkYazilir(bos, kilit), farkYazilir(bos, bos), farkYazilir(kilit, kilit), farkYazilir(irgat, irgat), farkYazilir(stoper, stoper)], [false, true, true, false, false, true, true, true]);
});
