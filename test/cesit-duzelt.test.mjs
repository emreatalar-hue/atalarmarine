import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { cesitDuzelt, duzeltOzellik, YAN, CESIT_METIN } = await import('../lib/sync/cesit-duzelt.js');
const { marintekText } = await import('../lib/sync/marintek-metin.js');
const { toMarintekItem } = await import('../lib/sync/marintek.js');
const { BIREBIR } = await import('../lib/sync/birebir.js');
const { METIN_SURUM } = await import('../lib/sync/marintek-apply.js');
const { slugify } = await import('../lib/sync/sualti.js');
const DATA = JSON.parse(readFileSync(new URL('../data/cesit-duzelt.json', import.meta.url), 'utf8'));
const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

const sayfa = (o) => ({ title: 'Ürün', brand: '', url: 'https://marintek.store/tr/urun/ornek/', crumbs: [], props: [], desc: [], images: [], ...o });
const cesit = (sku, attrs = []) => ({ sku, cur: true, tl: 100, attrs, images: [] });
const uret = (p, sku, place) => {
  const v = p.variants.find((x) => x.sku === sku);
  const it = toMarintekItem(p, v, 100, { place });
  return { it, t: marintekText(p, v, it.name, place) };
};
const advice = (html) => /<h2>Seçerken<\/h2><p>[^<]*<\/p>/.exec(html)?.[0];

test('çeşit düzeltme: satır yerinde değişir, null kaldırır, yeni satır eklenir, kayıtsız ürün değişmez', () => {
  const specs = [['Makara Ø', '50 mm'], ['Kırılma Yükü', '1.000 kg'], ['Maksimum Halat Ø', '12 mm']];
  assert.deepEqual(duzeltOzellik(specs, '6970166'), [['Kırılma Yükü', '1.000 kg']]);
  assert.deepEqual(duzeltOzellik([['Güç', '4 W'], ['Marka', 'Vetus']], '1766376B'), [['Marka', 'Vetus'], ['Voltaj', '12 V']]);
  assert.deepEqual(duzeltOzellik([['İTME GÜCÜ', '30 kgf']], '0239209b')[0], ['İTME GÜCÜ', '25 kgf'], 'kod ve ad harf büyüklüğüne bakmaz');
  assert.equal(duzeltOzellik(specs, 'YOK-1'), specs);
  assert.equal(cesitDuzelt('YOK-1'), null);
  assert.equal(cesitDuzelt(undefined), null);
});

test('çeşit düzeltme: değer metin üretilmeden uygulanır; cümle, özet ve tablo aynı', () => {
  const p = sayfa({ title: 'Trompet korna, paslanmaz çelik', desc: ['Trompet korna. 12V. Paslanmaz çelik.'], variants: [cesit('2110013'), cesit('2110014')] });
  const place = { group: 'tekne-elektrik', subgroup: 'korna' };
  const eski = uret(p, '2110013', place).t;
  const { it, t } = uret(p, '2110014', place);
  assert.equal(Object.fromEntries(eski.specs).Voltaj, '12 V');
  assert.equal(Object.fromEntries(t.specs).Voltaj, '24 V');
  assert.ok(t.html.includes('24 V') && t.short.includes('24 V') && !`${t.html}${t.short}`.includes('12 V'));
  assert.equal(it.name, 'Trompet korna, paslanmaz çelik, 24 V');
});

test('çeşit düzeltme: ad değişince adres, alt kategori ve aile adresi kaynak adından gelir', () => {
  const p = sayfa({ title: 'Osculati gazlı amortisör', brand: 'Osculati', url: 'https://marintek.store/tr/urun/osculati-gazli-amortisor/', variants: [cesit('3950001'), cesit('3950008', [['Açık boy (mm)', '254']])] });
  const { it } = uret(p, '3950001', { group: 'tekne-guverte', subgroup: null });
  assert.equal(it.name, 'Osculati amortisör montaj braketi, düz tip');
  assert.equal(it.autoName, 'Osculati gazlı amortisör (3950001)');
  assert.equal(it.url, 'https://marintek.store/tr/urun/osculati-gazli-amortisor/3950001/', 'products.family bu adresten hesaplanır');
  assert.equal(`${slugify(it.autoName)}-3950001`, 'osculati-gazli-amortisor-3950001-3950001');
  const run = src('lib/sync/run.js');
  assert.match(run, /slugify\(it\.autoName \|\| it\.name\)/);
  assert.match(run, /subgroupFor\(it\.group, it\.autoName \|\| it\.name\)/);
  assert.doesNotMatch(run.slice(run.indexOf('`UPDATE products SET name=$2'), run.indexOf('stats.content++')), /\bslug\s*=/, 'güncellemede adres yazılmaz');
  const diger = uret(p, '3950008', { group: 'tekne-guverte', subgroup: null }).it;
  assert.equal(diger.name, diger.autoName, 'kayıtsız çeşit aynı kalır');
});

test('çeşit düzeltme: aksesuarda kendi metni görünür, "Seçerken" öğüdü değişmez', () => {
  const place = { group: 'tekne-guverte', subgroup: 'amortisor' };
  const p = (sku) => sayfa({ title: 'Osculati gazlı amortisör', brand: 'Osculati', variants: [cesit(sku), cesit('X1')] });
  const { t } = uret(p('3950002'), '3950002', place);
  assert.match(t.html, /^<p>Gazlı amortisör için paslanmaz çelik montaj braketidir \(L tip\)\./);
  // Öğüt kodun kendisine ve kaynak başlığına göre seçilir: düzeltmesiz üretimle aynı cümle.
  const ham = marintekText({ ...p('3950002') }, { ...cesit('3950002'), sku: '3950002' }, 'Osculati gazlı amortisör', place);
  assert.ok(advice(t.html));
  assert.equal(advice(t.html), advice(ham.html));
  // lib/rewrite.js: bu metin aile metninden önce gelir ve üründe duran öğüt taşınır, gizli ürün açılmaz.
  assert.equal(CESIT_METIN['3950002'].ogut, true);
  assert.ok(!CESIT_METIN['3950002'].html.includes('Seçerken'));
  const rw = src('lib/rewrite.js');
  assert.match(rw, /Object\.assign\(out, CESIT_METIN\)/);
  assert.match(rw, /!Object\.hasOwn\(CESIT_METIN, r\.sku\)/);
  assert.match(rw, /if \(entry\.ogut\) out\.html \+= OGUT\.exec\(p\.description_html/);
  assert.match(rw, /pending = \(pending AND \$5::boolean\)/);
});

test('çeşit düzeltme: denetim raporunun A bölümü', () => {
  const o = (k) => DATA[k].ozellik;
  assert.deepEqual(o('0239225C'), { Voltaj: '24 V DC', Pervane: 'Kontra dönüşlü çift', 'Motor Gücü': '10 kW', 'İtme Gücü': '240 kgf', 'Uygun Tekne Boyu': '16-21 m' });
  assert.equal(DATA['0239225C'].ad, 'Quick Baş Manevra Pervanesi, 240 kgf, 24 V - Tünel Ø 250 mm');
  assert.equal(o('0239209B')['Motor Gücü'], '1,3 kW');
  for (const k of ['1364315', '1364327', '1364437']) assert.equal(o(k)['Çalışma Voltajı'], '24 V DC');
  assert.equal(o('1323719').Voltaj, '24 V');
  assert.equal(o('6970135')['Maksimum Çalışma Yükü'], '250 kg');
  assert.equal(o('6970141')['Maksimum Çalışma Yükü'], '300 kg');
  for (const k of ['6970168', '6970169', '6970170', '6970191', '6970192', '6970193']) assert.equal(o(k)['Maksimum Halat Ø'], '10 mm');
  for (const k of ['1463238', '1463248']) assert.equal(o(k)['Maksimum Voltaj'], '32 V');
  for (const k of ['6970166', '6970167']) assert.equal(o(k)['Maksimum Çalışma Yükü'], null);
  assert.equal(o('5266104B')['A (mm)'], '2.500');
  assert.equal(o('5266106B')['Ø (mm)'], '30');
  assert.equal(o('5266108B')['A (mm)'], 'Bize sorun', 'kaynakta 3 m ve 2.500 mm çelişiyor: değer yazılmaz');
  assert.equal(o('1966354B').Ø, '350 mm');
  assert.equal(o('0265400')['Maksimum Voltaj'], '48 V');
  assert.equal(o('1620434')['Sigorta değeri'], '13 A');
  assert.equal(o('5020121').Ağırlık, '11,6 kg');
});

test('çeşit düzeltme: veri dosyası kuralları', () => {
  assert.ok(Number(METIN_SURUM) >= 3);
  for (const [k, f] of Object.entries(DATA)) {
    assert.match(k, /^[0-9A-Z]+$/);
    assert.ok(!BIREBIR.has(k), `${k}: birebir ürün`);
    assert.ok(Object.keys(f).length && Object.keys(f).every((x) => ['ad', 'ozellik', 'kisa', 'metin', 'yan'].includes(x)), k);
    const s = JSON.stringify(f);
    assert.doesNotMatch(s, /[—–]|\d\.\d{1,2}\s?(?:mm|cm|m|kg|kW|L|V|W|A)\b/, `${k}: uzun tire ya da noktalı ondalık`);
    assert.doesNotMatch(f.ad || '', /zincir/iu, k);
    assert.equal(Boolean(f.metin), Boolean(f.kisa), k);
    if (f.metin) assert.ok(f.metin.length < 400, `${k}: kısa metin`);
    if (f.yan) assert.ok(f.ad && f.metin, `${k}: aksesuarın adı ve metni olmalı`);
  }
  assert.equal(DATA['2471162'].ozellik.Malzeme, null);
});

test('aile kartı ve çeşit seçici: aksesuar ortak adı bozmaz, kendi adıyla görünür', async () => {
  const { aileAdi } = await import('../lib/rows.js');
  const { ANA_AD } = await import('../lib/aile-sql.js');
  const { variantOptions, variantTable } = await import('../lib/variants.js');
  assert.equal(aileAdi('Osculati Şişme pasarella (4236680)', 'Osculati Şişme pasarella (4236680)', 'y'), 'Osculati Şişme pasarella');
  assert.equal(aileAdi('Osculati şişme can yeleği - Model A', 'Osculati şişme can yeleği, 40 kg üzeri - Model B', 'y'), 'Osculati şişme can yeleği');
  assert.equal(aileAdi('Ronstan 20 serisi makaralar - Model RF 1', 'Ronstan 20 serisi makaralar - Model RF 2', 'y'), 'Ronstan 20 serisi makaralar');
  assert.ok(YAN.has('3950001') && !YAN.has('3950008'));
  assert.match(ANA_AD('q.name', 'min'), /^coalesce\(min\(q\.name COLLATE "C"\) FILTER \(WHERE NOT \(q\.sku = ANY\(ARRAY\['/);
  const u = (id, name, price, attrs, yan) => ({ id, slug: `s${id}`, sku: `${id}`, name, price, inStock: true, thumb: '', attrs, ...(yan ? { yan } : {}) });
  const o = variantOptions([u(1, 'Osculati amortisör montaj braketi, düz tip', 100, {}, true), u(2, 'Amortisör - Boy 25 cm', 500, { Boy: ['25 cm'] }), u(3, 'Amortisör - Boy 38 cm', 600, { Boy: ['38 cm'] })], 1);
  assert.deepEqual(o.rows.map((r) => r.ad || r.cells[0]), ['25 cm', '38 cm', 'Osculati amortisör montaj braketi, düz tip'], 'aksesuar sonda');
  assert.equal(o.chips, false);
  assert.deepEqual(variantTable(o).keys, ['Boy']);
  const sade = variantTable(variantOptions([u(1, 'Ocak (1)', 900, {}), u(2, 'Ocak için gimbal kit', 100, {}, true)], 1));
  assert.deepEqual([sade.keys, sade.rows.map((r) => r.cells[0])], [['Ürün'], ['Ocak', 'Ocak için gimbal kit']]);
});

test('arama kartı: aile, eşleşen çeşitlerin kimliklerini taşır; çeşit tablosu ölçüler ayırmıyorsa adı yazar', async () => {
  const { collapseFamilies } = await import('../lib/search.js');
  const [f] = collapseFamilies([['a', 'g', true, 10, false, 1, 5], ['b', 'g', true, 12, false, 1, 5]]);
  assert.deepEqual(f.ids, ['a', 'b']);
  const { variantTable } = await import('../lib/variants.js');
  const row = (name, c) => ({ slug: name, code: name, name, thumb: '', cells: [c] });
  assert.deepEqual(variantTable({ keys: ['Volt'], rows: [row('Rozet, yanıyorum', '12'), row('Rozet, batıyorum', '12')] }).rows.map((r) => r.cells[0]), ['Rozet, yanıyorum', 'Rozet, batıyorum']);
  assert.deepEqual(variantTable({ keys: ['Volt'], rows: [row('Lamba', '12'), row('Lamba', '24')] }).keys, ['Volt']);
});
