// dekamarine.com kaynağı (lib/sync/deka.js) ve ürün dosyaları.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTL, toListItem, validateListing, crawlListing, dekaItems, dekaDelay, listUrl, loadDekaCatalog, DEKA_SCHEDULE } from '../lib/sync/deka.js';
import { SUBGROUPS } from '../lib/sync/subgroups.js';
import { isLocalSource } from '../lib/img-src.js';

const kayit = (id, x = {}) => ({ productId: id, stockCode: `K${id}`, name: `Ürün ${id}`, url: `/urun-${id}`, showPrice: true, kdvIncluded: false, productCartPrice: 938.954737, productCartPriceKDV: 187.79, productCartPriceStr: '₺938,95', totalStockAmount: 3, inStock: true, ...x });

test('deka: fiyat KDV hariç tutar + KDV; tutarsız ya da TL olmayan fiyat yazılmaz; stok', () => {
  assert.equal(parseTL('₺1.126,75'), 1126.75);
  assert.equal(parseTL('$18.17'), null);
  assert.equal(toListItem(kayit(1)).price, 1126.74);
  assert.equal(toListItem(kayit(1, { productCartPriceStr: '$18.17' })).price, null);
  assert.equal(toListItem(kayit(1, { productCartPrice: 500 })).price, null);
  assert.equal(toListItem(kayit(1, { productCartPriceKDV: 0 })).price, null);
  assert.equal(toListItem(kayit(1, { totalStockAmount: 0 })).inStock, false);
  assert.equal(toListItem(kayit(1, { showPrice: false })).inStock, false);
});

test('deka: liste sayfa sayfa, en az 3 sn arayla okunur; eksik liste reddedilir', async () => {
  const waits = [];
  const all = Array.from({ length: 250 }, (_, i) => kayit(i + 1));
  const f = async (u) => {
    const n = JSON.parse(new URL(u).searchParams.get('PagingJson')).PageNumber;
    return { ok: true, json: async () => ({ totalProductCount: 250, products: all.slice((n - 1) * 100, n * 100) }) };
  };
  const items = await crawlListing({ fetchImpl: f, sleep: async (ms) => waits.push(ms), delay: dekaDelay({ DEKA_DELAY_MS: '10' }) });
  assert.equal(items.length, 250);
  assert.deepEqual(waits, [3000, 3000]);
  assert.throws(() => validateListing(items.slice(0, 200), 250), /eksik/);
  assert.throws(() => validateListing(items, 250, 1000), /önceki/);
  assert.match(listUrl(2), /^https:\/\/www\.dekamarine\.com\/api\/product\/GetProductList\?/);
  assert.match(DEKA_SCHEDULE, /@19:20$/);
});

test('deka: yukarı yuvarlama, listeden kalkan ürün stok dışı, şüpheli fiyat korunur, metinsiz ve stoksuz yeni ürün eklenmez', () => {
  const u = (aile) => ({ ad: 'Deneme 10 mm', marka: 'Trem', grup: 'tekne-guverte', alt: 'kilit', aile, ozellik: { Çap: '10 mm' }, foto: [] });
  const metin = { a: { ozet: '{ad}: özet "tırnak" <b>.', baslik: 'Yeri', yer: 'Metin.', soru: [['Soru?', 'Yanıt.']] } };
  const catalog = { urun: { K1: u('a'), K2: u('a'), K3: u('a'), K4: u('yok'), K5: u('a') }, metin };
  const listing = [toListItem(kayit(1)), toListItem(kayit(3)), toListItem(kayit(4)), toListItem(kayit(5, { inStock: false })), toListItem(kayit(9))];
  const existing = new Map([['K2', { source: 'deka', price: 500, in_stock: true }], ['K3', { source: 'deka', price: 100, in_stock: true }]]);
  const r = dekaItems({ listing, catalog, existing });
  assert.deepEqual(r.items.map((x) => [x.sku, x.price, x.inStock]), [['K1', 1195, true], ['K2', 500, false], ['K3', 100, true]]);
  assert.equal(r.odd.length, 1);
  assert.deepEqual(r.noText, ['K4']);
  assert.equal(r.waiting, 1);
  assert.match(r.items[0].desc, /^<h2>Yeri<\/h2><p>Metin\.<\/p><h3>Soru\?<\/h3>/);
  assert.equal(r.items[0].short, '<p>Deneme 10 mm: özet "tırnak" &lt;b&gt;.</p>');
  assert.ok(dekaItems({ listing, catalog, existing, stale: true }).items.every((x) => !x.inStock));
});

test('deka: ürün dosyalarında yer, marka, fotoğraf ve metin geçerli; Seçerken bölümü ve uzun tire yok', async () => {
  const { urun, metin } = await loadDekaCatalog();
  const bad = [];
  for (const [k, p] of Object.entries(urun)) {
    if (!p.ad || p.ad.length > 160 || /\s{2,}|—/.test(p.ad)) bad.push(`${k} ad`);
    if (!SUBGROUPS[p.grup]?.some((s) => s.slug === p.alt)) bad.push(`${k} yer ${p.grup}/${p.alt}`);
    if (!p.foto?.length || !p.foto.every((f) => isLocalSource(f))) bad.push(`${k} foto`);
    if (!p.birebir && !metin[p.aile]) bad.push(`${k} metin`);
  }
  for (const [k, t] of Object.entries(metin)) {
    const all = [t.ozet, t.baslik, t.yer, ...(t.soru || []).flat()];
    if (all.some((x) => typeof x !== 'string' || !x.trim())) bad.push(`${k} boş alan`);
    if (/—|seçerken|dekamarine|deka marin|kaynakta|\bkaynak (?:yalnız|metn|diyor)|elimizdeki (?:ürün )?bilgi|kavelet|lumboz/i.test(all.join(' '))) bad.push(`${k} yasak ifade`);
  }
  assert.deepEqual(bad.slice(0, 20), []);
});

test('dekamarine: milimetre değerli satır elektrik başlığına düşen yalın "Giriş" / "Çıkış" adıyla yazılmaz', async () => {
  const { urun } = await loadDekaCatalog();
  for (const [k, p] of Object.entries(urun)) for (const [q, v] of Object.entries(p.ozellik || {})) if (/^(Giriş|Çıkış)$/.test(q)) assert.doesNotMatch(String(v), /^\s*(\d+ x )?[\d,./ ]+ ?mm$/, k);
});

test('sepet sınırı: metreli ve çok adetli üründe 200, stok daha azsa stok kadar; diğerinde 10; tedarikçi açıklaması birebir', async () => {
  const { maxQtyOf, birimOf, clampQty } = await import('../lib/unit.js');
  const u = { marka: '', grup: 'tekne-guverte', alt: 'halat', aile: 'a', foto: [] };
  const catalog = { metin: { a: { ozet: 'Ö.', baslik: 'B', yer: 'Y.', soru: [] } }, urun: { K1: { ...u, ad: 'Halat 10 mm', ozellik: { 'Satış birimi': '1 metre' } }, K2: { ...u, ad: 'Zincir', cokAdet: true, birebir: { short: '<p>Z</p>', html: '<p>Z</p>' }, aile: 'yok' }, K3: { ...u, ad: 'Kilit' } } };
  const r = dekaItems({ listing: [toListItem(kayit(1, { totalStockAmount: 900 })), toListItem(kayit(2, { totalStockAmount: 23 })), toListItem(kayit(3))], catalog });
  assert.deepEqual(r.items.map((x) => maxQtyOf(x.meta)), [200, 23, 10]);
  assert.equal(r.items[1].desc, '<p>Z</p>');
  assert.equal(birimOf(r.items[0].attrs), "metre");
  assert.equal(r.items[0].label, "1 metre fiyatı");
  assert.equal(birimOf(r.items[1].attrs), "");
  assert.deepEqual([clampQty('250', 200), clampQty('', 200), clampQty('2,5', 200), clampQty(12)], [200, 1, 1, 10]);
});

test('deka: bekletilen kod sitede yok, kategori eşlemesi geçerli', async () => {
  const { readFile } = await import('node:fs/promises');
  const j = async (f) => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), 'utf8'));
  const [urun, bekle, kat] = await Promise.all([j('deka-urun.json'), j('deka-bekle.json'), j('deka-kategori.json')]);
  assert.deepEqual(Object.keys(bekle).filter((k) => urun[k]), []);
  assert.deepEqual(Object.values(kat).filter((y) => !SUBGROUPS[y.split('/')[0]]?.some((s) => s.slug === y.split('/')[1])), []);
});
