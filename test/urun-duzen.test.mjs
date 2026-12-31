// Ürün sayfası düzeni: teknik tablo grupları, birlikte alınabilecekler ve sayfanın bölüm sırası (tasarim/AGRIEURO-DUZENI.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { specGroupOf, specGroups, specColumns } from '../lib/spec-groups.js';
import { togetherSkus } from '../lib/together.js';

test('özellik adı doğru gruba düşer', () => {
  const want = {
    genel: ['Marka', 'Model', 'Model kodu', 'Paket İçeriği', 'Beden'],
    motor: ['Güç', 'Maksimum güç', 'Motor Gücü', 'Silindir sayısı', 'Yakıt tankı', 'Şaft boyu', 'Dişli oranı', 'Marş', 'RPM', 'Trim / Tilt', 'Kumanda'],
    performans: ['En yüksek hız', 'Kullanım süresi', 'Derinlik sınırı', 'Çalışma Yükü (kg)', 'Kapasite', 'Sarma Hızı', 'Maksimum Çekme', 'İtme Gücü'],
    elektrik: ['Volt', 'Çalışma Voltajı', 'Amper Tüketimi', 'Güç Tüketimi', 'Batarya', 'Led', 'Kablo Ebadı', 'Polarite hassasiyeti', 'Işık Kaynağı'],
    boyut: ['Ağırlık (g)', 'Batarya ağırlığı', 'Boy', 'Boy x Yükseklik (mm)', 'Ø (mm)', 'A (mm)', 'L 1 (mm)', 'En', 'İç Ø', 'Hacim (L)', 'Kavaleta', 'Yükseklik'],
    malzeme: ['Renk', 'Materyal', 'Gövde Rengi', 'Finisyon'],
    uyum: ['Uygun Motor Modeli', 'Uygun Tekne Boyu', 'Uyumlu model', 'Muadili Champion', 'Bağlantı', 'Diş (BSPP)'],
    diger: ['Bilinmeyen özellik'],
  };
  for (const [g, keys] of Object.entries(want)) for (const k of keys) assert.equal(specGroupOf(k), g, k);
});

test('teknik tablolar: boş grup ve boş değer yazılmaz, hiçbir özellik kaybolmaz, iki sütun sırayı korur', () => {
  const g = specGroups({ Marka: ['Quick'], Volt: ['12 V'], Boy: [''], Watt: ['1.000 W', '1.500 W'] }, [['Marka', 'Quick'], ['Kategori', 'Irgat'], ['EAN', null]]);
  assert.deepEqual(g.map((x) => x.title), ['Genel', 'Elektrik ve elektronik']);
  assert.deepEqual(g[0].rows, [['Marka', 'Quick'], ['Kategori', 'Irgat']]);
  assert.deepEqual(g[1].rows, [['Volt', '12 V'], ['Watt', '1.000 W, 1.500 W']]);
  assert.deepEqual(specGroups(null), []);
  assert.deepEqual(specGroups('bozuk'), []);
  const [l, r] = specColumns(g);
  assert.deepEqual([...l, ...r], g);
  assert.ok(l.length && r.length);
  const big = [['a', 5], ['b', 16], ['c', 1]].map(([key, n]) => ({ key, rows: Array(n).fill(['x', 'y']) }));
  assert.deepEqual(specColumns(big).map((c) => c.map((x) => x.key)), [['a', 'c'], ['b']], 'büyük grup tek başına, küçükler öbür sütunda');
  assert.deepEqual(specColumns([]), [[], []]);
  assert.equal(specColumns(g.slice(0, 1))[1].length, 0);
});

test('açıklama bölümleri: fotoğraf varken kısa bölümler birleşir, fotoğraf bitince ayrı kalır, metin kaybolmaz', async () => {
  const { photoParts } = await import('../lib/desc-blocks.js');
  const b = ['A', 'B', 'C', 'D'].map((title) => ({ title, html: `<p>${title.repeat(300)}</p>` }));
  const out = photoParts(b, ['f1.jpg'], 500);
  assert.deepEqual(out.map((x) => [x.img, x.blocks.map((y) => y.title).join('')]), [['f1.jpg', 'AB'], ['', 'C'], ['', 'D']]);
  assert.deepEqual(photoParts([], ['f1.jpg']), []);
  assert.deepEqual(photoParts(b, []).map((x) => x.blocks.length), [1, 1, 1, 1]);
});

test('birlikte alınabilecekler: yalnız aynı modelin aksesuarı', () => {
  const of = (brand, name, subgroup = 'scooter') => togetherSkus({ brand, name, subgroup });
  assert.deepEqual(of('Sublue', 'Sublue Navbow Su Altı Scooter Yeşil'), ['SACnavydk25']);
  assert.deepEqual(of('Sublue', 'Sublue Vapor Su Altı Deniz Scooter Mavi'), ['VAPOR-YEDEK']);
  assert.deepEqual(of('Sublue', 'Sublue WhiteShark MixPro Siyah Su Altı Deniz Scooter'), ['SACMps05']);
  assert.deepEqual(of('Sublue', 'Sublue WhiteShark Mix Beyaz Su Altı Deniz Scooter'), ['SACMps05']);
  assert.deepEqual(of('Asiwo', 'Asiwo Manta Su Altı Scooter, Tek Batarya 126 Wh, Yeşil'), ['asiwo-manta-yedek']);
  assert.ok(of('ePropulsion', 'ePropulsion Spirit 1.0 Plus Kısa Şaft Elektrikli Dıştan Takma Motor').includes('SACst14'));
  assert.ok(!of('ePropulsion', 'ePropulsion Spirit 1.0 Evo Manuel 1 kW Kısa Şaft').includes('SACst14'), 'Evo için şarj cihazı listelenmemiş');
  for (const [b, n] of [['Sublue', 'Sublue Navbow Su Altı Scooter + Yedek Akü'], ['Sublue', 'Sublue Hagul Su Altı Deniz Scooter'], ['Asiwo', 'Asiwo Manta S Su Altı Scooter, 2 Batarya 126 Wh, Mavi'], ['Asiwo', 'Asiwo Mako Elektrikli Yüzme Tahtası, Mavi'], ['ePropulsion', 'ePropulsion Spirit 2 Uzun Şaft Elektrikli Dıştan Takma Motor 2 kW'], ['ePropulsion', 'ePropulsion Spirit 1 Kısa Şaft Elektrikli Dıştan Takma Deniz Motoru ve Batarya Seti 1 kW'], ['Osculati', 'Navbow klips']]) assert.deepEqual(of(b, n), [], n);
  assert.deepEqual(of('Sublue', 'Sublue Navbow Yedek Akü', 'batarya-aksesuar'), []);
  assert.deepEqual(togetherSkus(null), []);
});

test('ürün sayfasının bölümleri kararlaştırılan sırada, tek h1', () => {
  const s = readFileSync(new URL('../app/urun/[slug]/page.js', import.meta.url), 'utf8');
  const order = ['className="pk-crumbs"', 'ur-ad"', 'ur-kod"', '<Gallery', 'id="pk-pricebox"', 'ur-hizli"', '<ProductTools', 'ur-tablolar', '<VariantTable', 'birlikte-baslik"', 'Şu an baktığınız</h2>', 'id="aciklama"', 'id="yorumlar"', 'id="sorular"'].map((x) => s.indexOf(x));
  assert.ok(order.every((x) => x > 0), order.join());
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.equal(s.match(/<h1/g).length, 1);
});

test('çeşit tablosu: yarıdan fazlası boş sütun gizlenir, farklı fotoğraf varsa fotoğraf sütunu çıkar', async () => {
  const { variantOptions, variantTable } = await import('../lib/variants.js');
  const row = (cells, thumb = 'a') => ({ cells, thumb });
  const t = variantTable({ keys: ['Boy', 'Renk', 'Yük'], rows: [row(['1', '', '']), row(['2', 'Mavi', '']), row(['3', '', '5']), row(['4', 'Gri', ''])] });
  assert.deepEqual(t.keys, ['Boy', 'Renk'], 'tam yarısı boş sütun kalır');
  assert.deepEqual(t.rows.map((r) => r.cells.length), [2, 2, 2, 2]);
  assert.equal(t.photos, false);
  assert.equal(variantTable({ keys: [], rows: [row([]), row([], 'b'), row([], '')] }).photos, true);
  assert.deepEqual(variantTable({ keys: ['X'], rows: [row(['1']), row(['']), row([''])] }, 1).keys, ['X'], 'yalnız görünen satırlara bakılır');
  const m = variantTable({ keys: ['Boy', 'Renk', 'En'], rows: [row(['1 mm', '', '']), row(['', 'Mavi', '']), row(['', '', '5'])] });
  assert.deepEqual([m.keys, m.rows.map((r) => r.cells)], [['Ölçüler'], [['Boy: 1 mm'], ['Renk: Mavi'], ['En: 5']]], 'ölçüler kaybolmaz');
  const fam = [1, 2].map((id) => ({ id, slug: `s${id}`, sku: `k${id}`, name: `Kilit - Boy ${id}`, price: id, inStock: true, thumb: `f${id}`, attrs: { Boy: [`${id} mm`] } }));
  assert.deepEqual(variantOptions(fam, 1).rows.map((r) => r.thumb), ['f1', 'f2']);
});

test('satın alma alanı: teyitli teslim, stokta yok ve fiyatsız ürün kuralları', async () => {
  const { confirmDelivery } = await import('../lib/marka-bilgi.js');
  assert.equal(confirmDelivery({ brand: 'Highfield' }), true);
  assert.equal(confirmDelivery({ brand: 'Sublue', name: 'Sublue Navbow' }), false);
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const s = read('app/urun/[slug]/page.js');
  assert.match(s, /priced && !confirm \? shipBySentence\(\)/, 'teyitli üründe tarih hesaplanmaz');
  assert.match(s, /\{buyable && <div className="ur-odeme">/, 'stokta yoksa ödeme rozeti yok');
  assert.match(s, /mode=\{quote \? 'teklif' : buyable \? 'sepet' : 'haber'\}/);
  assert.match(s, /isShippingExtra\(p\.price\) \? <li className="is-ucret">Kargo \{feeText\(\)\}/, 'ücret lib/shipping.js kaynaklı');
  const b = read('components/StickyBuy.js');
  for (const t of ['Fiyat teklifi al', 'Gelince haber ver', 'Sepete ekle', 'WhatsApp']) assert.ok(b.includes(t), t);
});

test('teknik tablo: hortum ağzı, gaz tüketimi ve bakım elektrik başlığına girmez', () => {
  for (const [k, g] of [['Çıkış ağzı', 'uyum'], ['Giriş / Çıkış', 'uyum'], ['Egzoz çıkışı', 'uyum'], ['Giriş çapı', 'uyum'], ['Gaz tüketimi', 'performans'], ['Yakıt tüketimi', 'performans'], ['Bakım aralığı', 'genel'], ['Giriş voltajı', 'elektrik'], ['Güç tüketimi', 'elektrik'], ['Akım', 'elektrik']]) assert.equal(specGroupOf(k), g, k);
});
