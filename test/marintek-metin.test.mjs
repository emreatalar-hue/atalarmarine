// Sitede gösterilen marintek ürün metni (lib/sync/marintek-metin.js): tedarikçi cümlesi yayınlanmaz, olgular ayrıştırılır, HTML kaçırılır.
import test from 'node:test';
import assert from 'node:assert/strict';

const { factLine, marintekFacts, marintekText } = await import('../lib/sync/marintek-metin.js');
const place = { group: 'tekne-elektrik', subgroup: 'ic-aydinlatma' };
const product = (o = {}) => ({ brand: 'Hella Marine', props: [], desc: [], ...o });
const variant = (o = {}) => ({ sku: '1364183', attrs: [], ...o });

test('"Ad: değer" satırı ayrıştırılır; cümle, not ve adres satırı ayrıştırılmaz', () => {
  assert.deepEqual(factLine('Gerilim: 12 V'), ['Gerilim', '12 V']);
  assert.deepEqual(factLine('• motor hacmi : 635 cm³.'), ['Motor hacmi', '635 cm³']);
  assert.deepEqual(factLine('Bor x strok: 76 mm x 70 mm;'), ['Bor x strok', '76 mm x 70 mm']);
  for (const bad of ['Bu ürün teknenize değer katar.', 'Not: montaj ustaya bırakılmalıdır', 'Uyarı: dikkatli kullanın', 'http: //ornek.com', '12: 30', 'Gerilim:', 'Bilgi: İlk cümle. İkinci cümle', 'Bu çok uzun bir etiket adıdır gerçekten: değer'])
    assert.equal(factLine(bad), null, bad);
});

test('olgular: çeşit özelliği önceliklidir, ad tekrar etmez, uyum satırı ayrılır', () => {
  const f = marintekFacts(product({ props: [['gerilim', '24 V']], desc: ['Gerilim: 48 V', 'Güç: 5 W', 'Yamaha F20 serisi için'] }), variant({ attrs: [['Gerilim', '12 V']] }));
  assert.deepEqual(f.specs, [['Gerilim', '12 V'], ['Güç', '5 W']]);
  assert.deepEqual(f.fit, ['Yamaha F20 serisi için']);
});

const SENTENCES = [
  'Hella Marine lambaları yıllardır denizcilerin güvenle tercih ettiği kaliteli aydınlatma çözümleri arasındadır.',
  'Kompakt gövdesi sayesinde dar alanlara kolayca monte edilir.',
  'Deniz koşullarında uzun yıllar sorunsuz çalışır!',
];

test('tedarikçinin cümleleri metne, kısa metne ve özelliklere girmez', () => {
  const t = marintekText(product({ desc: [...SENTENCES, 'Gerilim: 12 V'] }), variant(), 'Hella Marine Merdiven Lambası', place);
  const all = `${t.html} ${t.short} ${JSON.stringify(t.specs)}`;
  for (const s of SENTENCES) assert.ok(!all.includes(s.replace(/[.!]$/, '')), s);
  assert.match(t.html, /12 V/);
});

test('noktayla biten kısa tanıtım cümlesi de yayınlanmaz', () => {
  const s = 'Teknenize şıklık katacak harika bir ürün.';
  const t = marintekText(product({ desc: [s] }), variant(), 'Hella Marine Merdiven Lambası', place);
  assert.ok(!t.html.includes('şıklık katacak'), t.html);
});

test('kaynaktan gelen her değer HTML olarak kaçırılır', () => {
  const x = '<img src=x onerror=alert(1)>';
  const t = marintekText(
    product({ brand: '<b>Marka</b>', props: [['Ölçü', '<script>1</script> & 2']], desc: [`Malzeme: ${x}`, '<i>A1</i> serisi için', 'Paslanmaz <gövde>'] }),
    variant(),
    `Lamba ${x}`,
    place
  );
  for (const html of [t.html, t.short]) {
    assert.doesNotMatch(html.replace(/<\/?(p|ul|li|h2)>/g, ''), /[<>]/, html);
    assert.doesNotMatch(html, /&(?!(amp|lt|gt);)/);
  }
  assert.match(t.html, /&lt;script&gt;1&lt;\/script&gt; &amp; 2/);
});

test('metinde yer / grup cümlesi yoktur; tür, marka, değer, çeşit ve seçim cümlesi vardır', () => {
  const vs = [variant({ sku: 'A1', cur: 'EUR', attrs: [['Boy', '14cm'], ['Renk', 'BEYAZ']] }), variant({ sku: 'A2', cur: 'EUR', attrs: [['Boy', '16cm'], ['Renk', 'BEYAZ']] })];
  const p = product({ brand: 'Nuova Rade', title: 'Esnek klips', variants: vs });
  const t = marintekText(p, vs[0], 'Nuova Rade Esnek klips - Boy 14 cm', { group: 'tekne-guverte', subgroup: 'klips' });
  assert.doesNotMatch(t.html, /bölümü|grubunda|listelenir|yer alır/);
  assert.match(t.html, /[Bb]oyu 14 cm, rengi beyaz/);
  assert.match(t.html, /boyları/);
  assert.match(t.html, /<h2>Seçerken<\/h2><p>/);
  assert.equal(t.short, '<p>Nuova Rade klips: boyu 14 cm, rengi beyaz.</p>');
});

test('seçim cümleleri: her alt grup için 3 farklı, kısa cümle; aksesuara ana ürünün öğüdü verilmez', async () => {
  const { SUBGROUPS } = await import('../lib/sync/subgroups.js');
  const { default: S } = await import('../data/alt-secim.json', { with: { type: 'json' } });
  for (const [g, list] of Object.entries(SUBGROUPS)) for (const s of list) assert.ok(S[`${g}/${s.slug}`], `${g}/${s.slug}`);
  const all = Object.values(S).flatMap((x) => x.cumle);
  assert.equal(new Set(all).size, all.length, 'tekrar yok');
  for (const [k, x] of Object.entries(S)) assert.ok(x.tur && x.cumle.length === 3, k);
  for (const c of all) assert.ok(c.split(/\s+/).length <= 22 && c.endsWith('.') && !c.includes('—'), c);
  const t = marintekText(product({ title: 'Masa braketi' }), variant(), 'Masa braketi', { group: 'tekne-guverte', subgroup: 'masa-ve-sandalye' });
  assert.ok(!S['tekne-guverte/masa-ve-sandalye'].cumle.some((c) => t.html.includes(c)));
});
