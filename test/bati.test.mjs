// batiteknoloji.com beslemesi (lib/sync/bati.js) ve ürün dosyaları.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parseBatiPage, fetchBati, BATI_GROUP } from '../lib/sync/bati.js';
import { buildFacets } from '../lib/spec-badges.js';
import { specIconFor } from '../lib/spec-icons.js';
import { SUBGROUPS } from '../lib/sync/subgroups.js';

process.env.BATI_RETRY_MS = '1';
const read = (p) => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), 'utf8'));
const urun = (sku, marka, ad, fiyat, stok = 'in stock', ek = '') => `<entry><g:id>1</g:id><g:title><![CDATA[${ad}]]></g:title><g:brand>${marka}</g:brand><g:mpn>${sku}</g:mpn><g:price>${fiyat} TRY</g:price>${ek}<g:availability>${stok}</g:availability><g:image_link>https://platincdn.com/1/a.png</g:image_link><g:link>https://batiteknoloji.com/x</g:link></entry>`;
const sayfa = (govde, next) => `<feed>${next ? `<link rel="next" href="${next}"/>` : ''}${govde}</feed>`;
const catalog = {
  A1: { ad: 'Soleron A1', marka: 'Soleron', alt: 'lityum-aku' },
  B1: { ad: 'Lexron B1', marka: 'Lexron', alt: 'invertor', foto: ['/bati-foto/b1.webp'], temsili: true },
  C1: { ad: 'Deye C1', marka: 'Deye', alt: 'invertor', bekle: 'deneme' },
};

test('bati: yalnız altı marka; fiyat yukarı yuvarlanır, stok listeden, bekleyen ve metni olmayan ürün eklenmez', async () => {
  const p1 = sayfa(urun('A1', 'Soleron', 'x', '83421.10') + urun('Z9', 'Asus', 'Steve Jobs', '5') + urun('B1', 'Lexron', 'y', '1240', 'out of stock'), 'https://batiteknoloji.com/xml-cikti/google-merchant?p=2');
  const p2 = sayfa(urun('C1', 'Deye', 'z', '100') + urun('YENI', 'Pantec', 'Yeni ürün', '100') + urun('A1', 'Soleron', 'x', '1'));
  const r = await fetchBati({ catalog, specs: { A1: { Güç: '10 W' } }, fetchImpl: async (u) => ({ ok: true, text: async () => (u.includes('p=2') ? p2 : p1) }) });
  assert.deepEqual(r.items.map((x) => [x.sku, x.price, x.inStock]), [['A1', 83995, true], ['B1', 1295, false]]);
  assert.deepEqual(r.held, ['C1']);
  assert.deepEqual(r.waiting.map((x) => x.sku), ['YENI']);
  assert.deepEqual(r.items[0].attrs, { Marka: ['Soleron'], Güç: ['10 W'] });
  assert.deepEqual(r.items[1].images, ['/bati-foto/b1.webp']);
  assert.equal(r.items[1].meta.representativeImage, true);
  assert.equal(r.items[0].group, BATI_GROUP);
});

test('bati: indirimli fiyat kullanılır; yarım ya da boş liste hata verir', async () => {
  assert.equal(parseBatiPage(sayfa(urun('A1', 'Soleron', 'x', '200', 'in stock', '<g:sale_price>150 TRY</g:sale_price>'))).items[0].price, 150);
  const get = (t) => fetchBati({ catalog, specs: {}, fetchImpl: async () => ({ ok: true, text: async () => t }) });
  await assert.rejects(get('<feed><entry>'), /yarım/);
  await assert.rejects(get('<feed></feed>'), /boş/);
  await assert.rejects(get(sayfa('<link rel="last" href="https://batiteknoloji.com/x?p=2"/>' + urun('A1', 'Soleron', 'x', '10'))), /sonraki sayfa/);
  await assert.rejects(get(sayfa(urun('A1', 'Soleron', 'x', '10').replace('10 TRY', '10,00 TL'))), /fiyatları okunamadı/);
});

test('bati: her ürünün alt kategorisi, teknik değeri, özgün metni ve fotoğrafı var', () => {
  const u = read('bati-urun.json');
  const o = read('ozellik/bati.json');
  const m = read('urun-metin/bati.json');
  const alt = new Set(SUBGROUPS[BATI_GROUP].map((s) => s.slug));
  const adlar = new Set();
  for (const [sku, c] of Object.entries(u)) {
    assert.ok(alt.has(c.alt), `${sku}: ${c.alt}`);
    assert.match(c.marka, /^(Soleron|Lexron|Pantec|EVE|Chisage|Deye)$/, sku);
    if (c.bekle) continue;
    assert.doesNotMatch(m[sku]?.html || '', /Paket \d|(?:750|210) W (?:DC|pompa|ya da)/, `${sku}: sitede olmayan ürüne gönderme`);
    assert.ok(Object.keys(o[sku] || {}).length, `${sku}: teknik değer yok`);
    assert.ok(m[sku]?.short && m[sku].html.length > 300, `${sku}: metin yok`);
    assert.doesNotMatch(JSON.stringify([c.ad, o[sku], m[sku]]), /—|batiteknoloji|elizler|acs enerji/i, sku);
    assert.ok(!adlar.has(c.ad), `aynı ad: ${c.ad}`);
    adlar.add(c.ad);
    assert.ok(c.foto?.length, `${sku}: fotoğraf yok`);
    for (const f of c.foto) if (f.startsWith('/')) assert.ok(existsSync(new URL(`../public${f}`, import.meta.url)), f);
  }
});

test('bati: güç süzgeci watt aralıklarıyla; hp yazılmaz', () => {
  const rows = ['12 W', '90 W', '285 W', '430 W', '2.000 W', '1,6 kW', '6,2 kW', '8 kW'].map((g, i) => ({ id: i, family: `f${i}`, attrs: { Güç: [g] } }));
  assert.deepEqual(buildFacets(rows, 4, { watt: true })[0].options.map((o) => o.label), ['100 W ve altı', '100 – 500 W', '1 – 3 kW', '3 – 10 kW']);
});

test('simge: pil yalnız Ah / Wh değerinde; pompa, can salı ve ocakta eski simgeler', () => {
  assert.equal(specIconFor('Kapasite', '200 Ah'), 'batarya');
  assert.equal(specIconFor('Enerji', '2.560 Wh'), 'batarya');
  assert.equal(specIconFor('Kapasite', '500 galon/saat'), 'hacim');
  assert.equal(specIconFor('Kapasite', '10 kişilik'), 'hacim');
  assert.equal(specIconFor('Enerji', 'Butan/Propan'), 'yakit');
});
