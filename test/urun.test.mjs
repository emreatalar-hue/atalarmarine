// Ürün sayfası güven öğeleri, kargoya veriliş tarihi, vitrin başlığı, marka/SEO ve mobil ilk ekran (w-urun).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('garanti satırı: marintek, X-Cape ve teklif ürünleri distribütör, sualtiscooter resmi dağıtıcı', async () => {
  const { warrantyLine } = await import('../lib/warranty.js');
  const dist = { strong: 'Türkiye distribütörü', rest: 'garantili ürünler.' };
  assert.deepEqual(warrantyLine({ source: 'marintek', brand: 'Hella Marine' }), dist);
  assert.deepEqual(warrantyLine({ source: 'su', brand: 'X-Cape' }), dist, 'X-Cape her kaynakta');
  assert.deepEqual(warrantyLine({ source: 'teklif', brand: 'Yamaha' }), dist);
  assert.deepEqual(warrantyLine({ source: 'su', brand: 'Sublue' }), { strong: 'Resmi dağıtıcı', rest: 'garantili ürünler.' });
  assert.equal(warrantyLine({ source: 'marintek', group_slug: 'tekne-kitap' }), null, 'kitapta garanti satırı yok');
});

test('çok satanlar: gerçek satış yetmeyip tamamlanırsa başlık "Öne çıkanlar"', async () => {
  const { bestsellerTitle, topRailsFor, RAIL_MIN, pickRails, bestsellerPool, CATEGORY_RAILS } = await import('../lib/rails.js');
  assert.equal(bestsellerTitle(RAIL_MIN), 'Çok satanlar');
  assert.equal(bestsellerTitle(RAIL_MIN + 5), 'Çok satanlar');
  assert.equal(bestsellerTitle(RAIL_MIN - 1), 'Öne çıkanlar');
  assert.equal(bestsellerTitle(0), 'Öne çıkanlar');
  const P = (id) => ({ id });
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => P(a + i));
  const railTitle = (sold, popular) => pickRails([...topRailsFor(sold.length), ...CATEGORY_RAILS], { 'cok-satan': bestsellerPool(sold, popular) }).find((r) => r.key === 'cok-satan')?.title;
  assert.equal(railTitle(range(1, RAIL_MIN), range(50, 60)), 'Çok satanlar');
  assert.equal(railTitle([P(1)], range(50, 60)), 'Öne çıkanlar');
  assert.equal(railTitle([], range(50, 60)), 'Öne çıkanlar');
  assert.equal(topRailsFor(0).find((d) => d.key === 'yeni').title, 'Yeni eklenenler', 'diğer vitrin değişmez');
});

test('kargoya veriliş tarihi: 3 iş günü, hafta sonu ve resmi tatiller atlanır (Europe/Istanbul)', async () => {
  const { shipByDate, shipDateText, shipBySentence, isBusinessDay, istanbulDay } = await import('../lib/ship-date.js');
  const at = (s) => new Date(s);
  const day = (s, n = 3) => { const d = shipByDate(at(s), n); return d && d.toISOString().slice(0, 10); };
  // Çarşamba → Perşembe, Cuma, Pazartesi
  assert.equal(day('2026-12-16T10:00:00+03:00'), '2026-12-21');
  assert.equal(shipDateText(shipByDate(at('2026-12-16T10:00:00+03:00'), 3)), '21 Aralık, Pazartesi');
  // Cumartesi → Pazartesi, Salı, Çarşamba
  assert.equal(day('2026-12-19T12:00:00+03:00'), '2026-12-23');
  // İstanbul saatiyle gün dönümü: UTC 21:30 = İstanbul 00:30 (ertesi gün)
  assert.equal(istanbulDay(at('2026-12-17T21:30:00Z')).toISOString().slice(0, 10), '2026-12-18');
  assert.equal(day('2026-12-17T21:30:00Z'), '2026-12-23'); // Cuma → Pzt, Salı, Çarşamba
  // Yılbaşı: 30 Aralık Çarşamba → 31 Per, (1 Ocak tatil), 4 Pzt, 5 Salı
  assert.equal(day('2026-12-30T09:00:00+03:00'), '2027-01-05');
  // 2027 Ramazan Bayramı: 8 Mart arife (yarım gün) ve 9–11 Mart atlanır. 5 Mart Cuma → 12 Cuma, 15 Pzt, 16 Salı
  assert.equal(day('2027-03-05T09:00:00+03:00'), '2027-03-16');
  // 2027 Kurban Bayramı 16–19 Mayıs (15 Mayıs arife, Cumartesi). 14 Mayıs Cuma → 20 Per, 21 Cuma, 24 Pzt
  assert.equal(day('2027-05-14T09:00:00+03:00'), '2027-05-24');
  // 2027 sabit tatiller: 23 Nisan Cuma, 1 Mayıs Cumartesi, 19 Mayıs; 15 Temmuz Per; 28 Ekim yarım + 29 Ekim
  assert.equal(isBusinessDay(new Date(Date.UTC(2027, 3, 23))), false);
  assert.equal(isBusinessDay(new Date(Date.UTC(2027, 6, 15))), false);
  assert.equal(isBusinessDay(new Date(Date.UTC(2027, 9, 28))), false);
  assert.equal(isBusinessDay(new Date(Date.UTC(2027, 9, 29))), false);
  assert.equal(isBusinessDay(new Date(Date.UTC(2027, 9, 27))), true);
  // 2026 bayramları
  assert.equal(isBusinessDay(new Date(Date.UTC(2026, 4, 27))), false);
  assert.equal(isBusinessDay(new Date(Date.UTC(2026, 2, 19))), false);
  // Tatil tablosunda olmayan yıla taşan tarih vaat edilmez
  assert.equal(shipByDate(at('2027-12-29T09:00:00+03:00'), 3), null);
  assert.equal(shipBySentence(at('2027-12-29T09:00:00+03:00'), 3), null);
  assert.deepEqual(shipBySentence(at('2026-12-16T10:00:00+03:00'), 3), { lead: 'Bugün öderseniz en geç', date: '21 Aralık, Pazartesi', tail: 'kargoda.' });
  assert.doesNotMatch(read('lib/ship-date.js'), /teslim edilir|kapınızda/);
});

test('güvenli havale kutusu: unvan ve IBAN koda sabit yazılmaz', () => {
  assert.doesNotMatch(read('components/SafePay.js'), /Zentra|TR\d{2}/);
});

test('marka adı ve ana sayfa SEO: tek biçim, uzunluk sınırları, WebSite + SearchAction', async () => {
  const { SITE_NAME, SITE_ALT_NAMES, HOME_TITLE, HOME_DESCRIPTION, websiteJsonLd } = await import('../lib/brand.js');
  assert.equal(SITE_NAME, 'Atalar Marine');
  assert.ok(HOME_TITLE.length <= 60, `başlık ${HOME_TITLE.length} karakter`);
  assert.ok(HOME_DESCRIPTION.length <= 155, `açıklama ${HOME_DESCRIPTION.length} karakter`);
  for (const w of ['Motor', 'Bot', 'Tekne']) assert.ok(HOME_TITLE.includes(w), w);
  assert.doesNotMatch(HOME_TITLE + HOME_DESCRIPTION, /peşin|tarım|bilgisayar|otomotiv|zentra/i);
  const ld = websiteJsonLd('https://atalarmarine.com/');
  assert.equal(ld['@type'], 'WebSite');
  assert.equal(ld.url, 'https://atalarmarine.com/');
  assert.deepEqual(ld.alternateName, ['AtalarMarine']);
  assert.ok(!SITE_ALT_NAMES.some((n) => /\.com/.test(n)), 'alan adı ad olarak verilmez');
  assert.equal(ld.potentialAction.target.urlTemplate, 'https://atalarmarine.com/ara?q={search_term_string}');
  assert.equal(ld.potentialAction['query-input'], 'required name=search_term_string');
});

test('kategori içeriği, açıklama blokları ve özellik rozetleri: eksik / bozuk veri sayfayı düşürmez', async () => {
  const { normalizeContent, categoryContent, categoryImage, faqLd } = await import('../lib/category-content.js');
  assert.deepEqual(categoryContent('olmayan-kategori').sss, []);
  assert.equal(categoryContent('../../package').h1, '', 'dizin dışına çıkılmaz');
  assert.equal(categoryImage('olmayan-kategori'), '');
  assert.equal(faqLd([]), null);
  const c = normalizeContent({ h1: 'A', giris: 'tek', karsilastirma: [{ baslik: 'T', sutunlar: ['a', 'b', 'c'], satirlar: [['1', 2], 'bozuk'] }, { sutunlar: ['a'] }], sss: [{ s: 'x' }, { s: 's', c: 'c' }], altlar: { 'a-b': { kisa: 'k' }, 'A B': {} } });
  assert.deepEqual(c.giris, ['tek']);
  assert.deepEqual(c.karsilastirma.map((t) => t.satirlar), [[['1', '2', '']]]);
  assert.equal(c.sss.length, 1);
  assert.deepEqual(Object.keys(c.altlar), ['a-b']);
  const { descBlocks } = await import('../lib/desc-blocks.js');
  assert.deepEqual(descBlocks('<p>g</p><h2>Bir</h2><p>1</p><h2>Boş</h2><h2 id="x">İki</h2><ul><li>2</li></ul>').map((b) => b.title), ['', 'Bir', 'İki']);
  assert.deepEqual(descBlocks(''), []);
  const { specBadges, specLine } = await import('../lib/spec-badges.js');
  assert.deepEqual(specBadges({ Marka: ['X'], Renk: ['Mavi'], 'Güç': ['6 Hp'], 'Maksimum güç': ['4,4 kW'] }).map((x) => x.k), ['Güç', 'Renk']);
  assert.equal(specLine({ Marka: ['X'] }), '');
  const { cardNote } = await import('../lib/spec-badges.js');
  assert.equal(cardNote({ Boy: ['2,90 m'], 'Kişi': ['4'], 'Ağırlık': ['39 kg'] }).replace(/\u00a0/g, ' '), '2,90 m, 39 kg, 4 kişi');
  assert.equal(cardNote({ 'Sonar Coverage': ['20° & 60° @ -10 db'], 'Çekilen Akım': ['850 mA'], 'En B cm': ['160'], 'Açık ebat': ['60cmx48cmx79cm h'] }), '', 'ölçü dizisi, açı ve akım yazılmaz');
  assert.equal(cardNote({ 'Güç': ['60 Hp'], 'Şaft boyu': ['L (527 mm)'] }).replace(/\u00a0/g, ' '), '60 Hp, uzun şaft', 'harfle yazılan şaft boyu sözcükle yazılır');
});

test('karşılaştırma adayı: aynı alt kategori, aynı tür, yakın fiyat', async () => {
  const { compareScore, kindOf } = await import('../lib/compare-rules.js');
  const p = (name, price, subgroup = 's', attrs = {}, brand = '') => ({ name, price, subgroup, attrs, brand });
  assert.equal(kindOf('ePropulsion Spirit 2 Uzun Şaft Elektrikli Dıştan Takma Motor 2 kW', 'ePropulsion'), kindOf('Tohatsu ALARIS 6.0 6 kW Elektrikli Dıştan Takma Deniz Motoru (9,9 Hp Muadili), Kısa', 'Tohatsu'));
  assert.equal(compareScore(p('Highfield Ultralite 290 cm Alüminyum Taban Şişme Bot', 175995), p('Oceansouth Profesyonel Alüminyum T-Top', 68314)), null, 'bot ile T-Top karşılaştırılmaz');
  assert.equal(compareScore(p('Osculati Can yeleği. EN ISO 12402-3. 150N.', 1581), p('Osculati Otomatik şişme can yeleği için tekrar kullanım kiti', 2247)), null, 'yelek ile yenileme kiti karşılaştırılmaz');
  assert.ok(compareScore(p('Osculati Can yeleği. EN ISO 12402-3. 150N.', 1581), p('Osculati Can yeleği. EN ISO 12402-4. 100N.', 1041)) !== null);
  assert.equal(compareScore(p('X Bot', 1000), p('Y Bot', 1100, 'baska')), null, 'başka alt kategori');
  assert.equal(compareScore(p('X Şişme Bot', 1000), p('Y Şişme Bot', 9000)), null, 'fiyat bandı');
});
