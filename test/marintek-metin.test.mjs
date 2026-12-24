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

const text1 = (p, place, name = p.title) => marintekText({ props: [], desc: [], brand: '', ...p }, variant(p.v || {}), name, place);

test('kitap: dil, sayfa, kapak ve basım yılı Türkçe yazılır; İngilizce künye ve montaj öğüdü çıkmaz', async () => {
  const p = { title: 'Going Foreign', desc: ['Going Foreign', 'Barry Pickthall, Adlard Coles Nautical (2010) - 144 pages - Paperback'] };
  const t = text1(p, { group: 'tekne-kitap', subgroup: 'ingilizce' });
  assert.match(t.html, /İngilizcedir, basım yılı 2010\. 144 sayfadır ve karton kapaklıdır\./);
  assert.doesNotMatch(t.html, /pages|Paperback|montaj/i);
  const { toMarintekItem, realBrand } = await import('../lib/sync/marintek.js');
  const page = (title) => ({ title, brand: realBrand('Kitap'), url: 'https://marintek.store/tr/urun/x/', variants: [{ sku: '1', attrs: [] }] });
  const name = (title) => toMarintekItem(page(title), page(title).variants[0], 5, { place: { group: 'tekne-kitap', subgroup: 'ingilizce' } });
  assert.deepEqual([name('Going Foreign').name, name('Going Foreign').brand], ['Going Foreign, kitap', null]);
  assert.equal(name('Crewing: Around The World Crewing: Around The World').name, 'Crewing: Around The World, kitap');
  assert.equal(realBrand('Yerli Üretim'), '');
});

test('öğüt ürünün türüne uyar: usturmaça halatına basınç, kelepçeye Waterlock, elastik halata yakma öğüdü verilmez', () => {
  const many = (p, place) => Array.from({ length: 30 }, (_, i) => text1({ ...p, v: { sku: `K${i}` } }, place).html).join(' ');
  assert.doesNotMatch(many({ title: 'Usturmaça halatı' }, { group: 'tekne-guverte', subgroup: 'usturmaca-ve-ekipmani' }), /basın[cç]/i);
  assert.doesNotMatch(many({ title: 'Eurocover usturmaça kılıfı' }, { group: 'tekne-guverte', subgroup: 'usturmaca-ve-ekipmani' }), /basın[cç]/i);
  assert.doesNotMatch(many({ title: 'AISI 316 paslanmaz çelik kelepçe' }, { group: 'tekne-motor-aksami', subgroup: 'egzoz-sistemi' }), /Waterlock/i);
  assert.doesNotMatch(many({ title: 'Elastik halat' }, { group: 'tekne-guverte', subgroup: 'halat' }), /yakın/);
  assert.doesNotMatch(many({ title: 'Rapid Coat renkli saten vernik' }, { group: 'tekne-boya-bakim', subgroup: 'vernik' }), /arasında hafif zımpara/);
  assert.doesNotMatch(many({ title: 'Şişme botlar için taşıma tekerleği' }, { group: 'sisme-bot', subgroup: 'ekipman' }), /hypalon|Pompa/);
  assert.match(text1({ title: 'ALEPH. Tamburlu model', brand: 'Quick' }, { group: 'tekne-demirleme-rihtim', subgroup: 'irgat' }).html, /ırgat/);
});

test('aynı güç iki kez, harf adlı ölçü hiç yazılmaz; 24 V çeşitte sayfanın 12 V satırı alınmaz', () => {
  const t = text1({ title: 'HECTOR. Tambursuz model', props: [['Motor Gücü', '700W'], ['Voltaj', '12V']], v: { attrs: [['Watt', '700'], ['Volt', '24']] } }, { group: 'tekne-demirleme-rihtim', subgroup: 'irgat' });
  assert.match(t.html, /motor gücü 700 W/);
  assert.doesNotMatch(t.html, /, gücü/);
  assert.ok(!t.specs.some(([k]) => k === 'Voltaj'));
  assert.doesNotMatch(text1({ title: 'Kauçuk egzoz çıkışı', v: { attrs: [['A Ø (mm)', '97']] } }, { group: 'tekne-motor-aksami', subgroup: 'egzoz-sistemi' }).html, / a çapı/);
});

test('öğüt ürün türünün konusudur: aksesuara elektrik, yakıt katkısına ve cilaya durulama öğüdü verilmez', () => {
  const all = (title, group, subgroup) => Array.from({ length: 20 }, (_, i) => text1({ title, v: { sku: `K${i}` } }, { group, subgroup }).html).join(' ');
  const elektrik = /sigorta|amper|kablo kesit|voltaj|gerilim/i;
  for (const t of ['Klima hortumu', 'Klima menfezi', 'Klima ızgarası']) assert.doesNotMatch(all(t, 'tekne-elektrik', 'klima'), elektrik, t);
  for (const t of ['Silecek kolu', 'Silecek lastiği', 'Silecek su tankı']) assert.doesNotMatch(all(t, 'tekne-elektrik', 'silecek'), elektrik, t);
  assert.doesNotMatch(all('G4 led ampul', 'tekne-elektrik', 'ic-aydinlatma'), /kesim çapı|gömme/i);
  for (const t of ['Yakıt katkısı', 'Tik yağı', 'Cila', 'Pasta', 'Parlatıcı']) assert.doesNotMatch(all(t, 'tekne-boya-bakim', 'temizlik-bakim-kimyasallari'), /bol suyla durula/i, t);
  assert.doesNotMatch(all('Ancor marin kablo', 'tekne-elektrik', 'kablo'), /şönt|röle|diyot/i);
  assert.doesNotMatch(all('Plastik koltuklar için koruyucu kılıf', 'tekne-kabin', 'koltuk-ve-aksesuari'), /ayak yüksekliği|oturma yüksekliği/i);
});

test('çelişen dönüş yönü gösterilmez; tutarlı olan kalır', () => {
  const t = (d) => text1({ title: 'Eksantrik pompa', props: [['Dönüş', d]] }, { group: 'tekne-motor-aksami', subgroup: 'pervane' });
  assert.ok(!t('Sağ (LH)').specs.some(([k]) => /dönüş/i.test(k)));
  assert.doesNotMatch(t('Sağ (LH)').html, /LH/);
  assert.deepEqual(t('Sol (LH)').specs, [['Dönüş', 'Sol (LH)']]);
});

test('çalışma yükü olarak açıklanan değer "kırılma yükü" diye gösterilmez', () => {
  const f = (v) => marintekFacts(product({ props: [['Kırılma Yükü', v]], desc: ['Maksimum çalışma yükü 250 kg'] }), variant()).specs.map(([k]) => k);
  assert.ok(f('250 kg').includes('Çalışma Yükü') && !f('250 kg').includes('Kırılma Yükü'));
  assert.ok(f('750 kg').includes('Kırılma Yükü'));
});
