// Marintek değerlerinin Türkçe biçimi (lib/sync/bicim.js), ekler (lib/sync/tr-ek.js), sualtiscooter adları ve T-Top yeri.
import test from 'node:test';
import assert from 'node:assert/strict';

const { bicimMetin, bicimAd, bicimDeger, bicimUrun } = await import('../lib/sync/bicim.js');
const { tamlayan, baslikTuru } = await import('../lib/sync/tr-ek.js');

test('biçim: ondalık virgül, birim boşluğu ve yazımı, kesme işareti', () => {
  const want = {
    '2.8 KG': '2,8 kg', '11.8 kW': '11,8 kW', '4.5cm': '4,5 cm', '12V': '12 V', '1400KG': '1.400 kg', '6.5 LT/DAK': '6,5 L/dakika', '14 FEET/4.27 m': '14 ft/4,27 m', '12/24V': '12/24 V', '12V/5W': '12 V/5 W',
    "Bebek (15 kg´a kadar)": "Bebek (15 kg'a kadar)", '4´lü terminal': "4'lü terminal", '1 1/2“ (38mm)': '1 1/2" (38 mm)', '1¨¼': '1¼"', '10-30V DC': '10-30 V DC', '25.5x11.5 cm': '25,5x11,5 cm', '0,53 kg/mt': '0,53 kg/m',
    'Ebat M2.9x13': 'Ebat M2,9x13', '10,000A @ 14V DC': '10.000 A @ 14 V DC', '70mmx50mm': '70 mm x 50 mm', '10.000 litre': '10.000 litre', '07cm': '7 cm', '2000 Watt': '2.000 W', '“T“ profilli ray': '"T" profilli ray', '6500 L L/dak': '6.500 L/dakika', '1050N(105kgf)': '1.050 N (105 kgf)',
  };
  for (const [a, b] of Object.entries(want)) assert.equal(bicimMetin(a), b, a);
});

test('biçim: model ve parça kodlarına dokunulmaz', () => {
  for (const s of ['F20A', '47.26.126', 'CVB 10.10', '1210-0001-P', 'HELIX 7', 'Laser 4.7 yelken', 'Aquadrive CVB 30.20', 'RC 7250-1.5', 'Q401J-112S-3A', '31395-2512-3A', '04325-143L', 'WPC 24/3500-90A', 'S-300W', 'RF 30100A', 'RF 94A',
    'ZF 15V (2:1)', 'M4.15-M4.17', 'LIB5055 (19.66.402)', 'XNT 9 DB 74 T', 'DRW180A', 'IP 6K 9K', 'ASC 2L Tulum', 'Vetus 55N serisi fener', 'M-SC 3.5'])
    assert.equal(bicimMetin(s), s, s);
  for (const [k, v] of [['Renk', '8W'], ['Renk', '1G'], ['Model', 'RC 1190-1.0'], ['Uygun Motor Modeli', 'M4.15'], ['Nacra', '5.2'], ['Beden', '2L']]) assert.equal(bicimDeger(k, v), v, `${k} ${v}`);
});

test('biçim: birimsiz ondalık yalnız ölçü adı taşıyan özellikte çevrilir; büyük harfli değer ve ad düzelir', () => {
  assert.equal(bicimDeger('Ø (mm)', '5.5'), '5,5');
  assert.equal(bicimDeger('Ebat (mm)', '4.8x13'), '4,8x13');
  assert.equal(bicimDeger('Renk', 'SARI'), 'Sarı');
  assert.equal(bicimDeger('Renk', 'KOYU GRİ'), 'Koyu Gri');
  assert.equal(bicimAd('AÇIK BOY (CM)'), 'Açık boy (cm)');
  assert.equal(bicimAd('VİDA Ø (mm)'), 'Vida Ø (mm)');
  assert.equal(bicimAd('Sarma Hızı (mt/dak.)'), 'Sarma Hızı (m/dakika)');
});

test('biçim yinelenebilir; kod, adres ve fiyat değişmez', () => {
  const p = { slug: 'x-1.5', url: 'u', props: [['Ağırlık', '1.5KG']], desc: ['Gerilim: 12V'], variants: [{ sku: '1.5KG', tl: 1.5, attrs: [['Boy (mt)', '2.5']] }] };
  const a = bicimUrun(p);
  assert.deepEqual(bicimUrun(a), a);
  assert.deepEqual([a.slug, a.variants[0].sku, a.variants[0].tl], ['x-1.5', '1.5KG', 1.5]);
  assert.deepEqual([a.props, a.desc, a.variants[0].attrs], [[['Ağırlık', '1,5 kg']], ['Gerilim: 12 V'], [['Boy (m)', '2,5']]]);
});

test('binlik nokta: birimli sayıda; yıl, model, kod ve birimsiz sayıda yok', () => {
  for (const [a, b] of Object.entries({ '10600kg': '10.600 kg', '2.500 kg': '2.500 kg', '0.148 kg': '0,148 kg', '700-1000W': '700-1.000 W', '900 kg': '900 kg', '1.4 m': '1,4 m' })) assert.equal(bicimMetin(a), b, a);
  for (const s of ['1998 ve sonrası', 'NMEA 2000', 'ISO 7840', 'Rule 1100', 'RF 1661']) assert.equal(bicimMetin(s), s);
  assert.equal(bicimDeger('Kopma yükü (kg)', '10600'), '10.600');
  assert.equal(bicimDeger('Lümen', '12000'), '12.000');
  for (const [k, v] of [['Model', 'WCD 2022'], ['Ürün Kodu', '10600'], ['Üretim yılı', '2021'], ['Uygun Motor Modeli', 'DF 1500']]) assert.equal(bicimDeger(k, v), v);
});

test('boşluk ve nokta temizliği: " .", "..", " ,"', () => {
  for (const [a, b] of Object.entries({ 'Quick Marine Lighting . Model': 'Quick Marine Lighting. Model', '550 kg..': '550 kg.', 'beyaz , kırmızı': 'beyaz, kırmızı', '958c HD, , 958c': '958c HD, 958c', '18..35V': '18-35 V', 've benzeri...': 've benzeri...', '. Hızlı soğutma': 'Hızlı soğutma' })) assert.equal(bicimMetin(a), b, a);
  assert.equal(bicimDeger('Çalışma yükü', '550 kg..'), '550 kg');
  assert.equal(bicimDeger('Renk', 'Beyaz , kırmızı lensli'), 'Beyaz, kırmızı lensli');
});

test('çeşit sıralaması binlik noktayı ve ondalık virgülü sayı sayar', async () => {
  const { naturalCompare } = await import('../lib/variants.js');
  assert.deepEqual(['2.500 kg', '10.600 kg', '900 kg', '1.400 kg'].sort(naturalCompare), ['900 kg', '1.400 kg', '2.500 kg', '10.600 kg']);
  assert.deepEqual(['2,5 mm', '2,25 mm', '10 mm', 'Beyaz'].sort(naturalCompare), ['2,25 mm', '2,5 mm', '10 mm', 'Beyaz']);
});

test('ekler ve ürün türü', () => {
  const g = { 'sintine pompası': 'sintine pompasının', bardaklık: 'bardaklığın', halat: 'halatın', kilit: 'kilidin', kürek: 'küreğin', 'koç boynuzu': 'koç boynuzunun', menteşe: 'menteşenin', amortisör: 'amortisörün', klips: 'klipsin' };
  for (const [a, b] of Object.entries(g)) assert.equal(tamlayan(a), b);
  assert.equal(baslikTuru('Esnek klips'), 'klips');
  assert.equal(baslikTuru('Merdiven Lambası, 12 V'), 'merdiven lambası');
  assert.equal(baslikTuru('hararet göstergesi sensörü'), 'hararet göstergesi sensörü');
  assert.equal(baslikTuru('Masa braketi', ['masa']), 'masa braketi', 'masa braketi masa değildir');
  assert.equal(baslikTuru('Seyir fenerleri'), 'seyir feneri');
  assert.equal(baslikTuru('Vetus Firenze'), null);
  for (const t of ['acil durum merdiveni', 'acil durum anahtarı', 'ilk yardım çantası', 'çöp torbası braketi', 'su altı dürbünü', 'su seviyesi göstergesi', 'fırın ön camı']) assert.equal(baslikTuru(`3 basamaklı ${t}`), t);
  assert.equal(baslikTuru('Eno - 55036 Tutacak düğmesi', [], 'Eno'), 'tutacak düğmesi');
  assert.deepEqual([tamlayan('sintine süzgeç'), tamlayan('elektro-valf'), tamlayan('sintine süzgeci')], ['sintine süzgecin', 'elektro-valfin', 'sintine süzgecinin']);
});

test('sualtiscooter adları', async () => {
  const { suName } = await import('../lib/sync/sualti.js');
  const want = {
    'Asiwo Manta Su Altı Scooter- Tek Batarya 126WH -Turuncu': 'Asiwo Manta Su Altı Scooter, Tek Batarya 126 Wh, Turuncu',
    'Asiwo Mako Elektrikli Yüzme Tahtası-Yeşil': 'Asiwo Mako Elektrikli Yüzme Tahtası, Yeşil',
    'Sublue Vapor Su Altı Deniz Scooter SARI': 'Sublue Vapor Su Altı Deniz Scooter Sarı',
    'Sublue Navbow Su Altı Sea Scooter YEŞİL + Yedek Akü Seti': 'Sublue Navbow Su Altı Scooter Yeşil + Yedek Akü Seti',
    'Suex Goldfinder-XK Dalış Su Altı Scooter': 'Suex Goldfinder-XK Dalış Su Altı Scooter',
    'ePropulsion Spirit 1.0 Evo Manuel 1 kw Kısa Şaft': 'ePropulsion Spirit 1.0 Evo Manuel 1 kW Kısa Şaft',
    'Highfield Ultralite 220cm Alüminyum Taban': 'Highfield Ultralite 220 cm Alüminyum Taban',
  };
  for (const [a, b] of Object.entries(want)) {
    assert.equal(suName(a), b);
    assert.equal(suName(b), b, 'yinelenebilir');
  }
});

test('T-Top güverteye yerleşir; bot, kürek, oturak ve gölgelik yerinde kalır', async () => {
  const { placeByName, subgroupFor } = await import('../lib/sync/subgroups.js');
  const bot = { group: 'sisme-bot', subgroup: null, known: true };
  assert.deepEqual(placeByName(bot, 'Profesyonel Alüminyum T-Top'), { ...bot, group: 'tekne-guverte', subgroup: 't-top' });
  assert.equal(placeByName(bot, 'Alüminyum Tabanlı Şişme Bot'), bot);
  const other = { group: 'tekne-guverte', subgroup: 'aksesuar' };
  assert.equal(placeByName(other, 'T-Top kamış yuvası'), other);
  for (const n of ['Bot küreği, alüminyum', 'Alüminyum oturak', 'Bot gölgeliği alüminyum', 'Şişme botlar için teleskopik tente']) assert.equal(subgroupFor('sisme-bot', n), 'ekipman', n);
  assert.equal(subgroupFor('sisme-bot', 'X-Cape Alüminyum Tabanlı Şişme Bot'), 'aluminyum');
});

test('"Diş Ø" yazım hatası: iç çap varsa ya da mm ise "Dış Ø"; gerçek diş ölçüsü kalır', () => {
  const key = (v, extra = []) => bicimUrun({ props: extra, variants: [{ sku: '1', attrs: [['Diş Ø', v]] }] }).variants[0].attrs[0][0];
  assert.equal(key('28mm', [['İç Ø', '19mm']]), 'Dış Ø');
  assert.equal(key('1 5/16“ (33.3 mm)', [['İç Ø', '1“']]), 'Dış Ø');
  assert.equal(key('50mm'), 'Dış Ø');
  assert.equal(key('1 1/2“'), 'Diş Ø');
  assert.equal(key('1/4“ NPT'), 'Diş Ø');
});

test('boşluklu kesme birleşir; kaynak yazım hataları düzelir', async () => {
  const want = { "8 'li paket": "8'li paket", '3 kg’ lık tüp': "3 kg'lık tüp", '35 mm’ ye kadar': "35 mm'ye kadar", '1100 kg´ kadar': "1.100 kg'a kadar", '1 bar´ da': "1 bar'da" };
  for (const [a, b] of Object.entries(want)) assert.equal(bicimMetin(a), b);
  const { fixTypos } = await import('../lib/sync/marintek-store.js');
  assert.deepEqual(fixTypos({ slug: 'ruzgar', a: 'Butan/Propan 28-30 Bar', b: 'rüzgar imkanı', c: 'Kavelata ve kavelata', d: 'ampreraj', e: 'Kurtağızı' }), { slug: 'ruzgar', a: 'Butan/Propan 28-30 mbar', b: 'rüzgâr imkânı', c: 'Kavaleta ve kavaleta', d: 'amperaj', e: 'Kurtağzı' });
});

test('yazım düzeltmesi adres, slug ve görsel yoluna uygulanmaz', async () => {
  const { fixTypos } = await import('../lib/sync/marintek-store.js');
  const p = { slug: 'vetus-makina-dairesi', url: 'https://marintek.store/tr/urun/vetus-makina-dairesi/', images: ['/img/makina isolasyon.jpg', '/img/makina-1.jpg'], title: 'Vetus makina dairesi isolasyonu' };
  const q = fixTypos(p);
  assert.deepEqual([q.slug, q.url, q.images[1]], [p.slug, p.url, p.images[1]]);
  assert.equal(q.title, 'Vetus makine dairesi izolasyonu');
});

test('elle yazılmış metinlerde yazım birliği; ağır motorda "tek kişi" denmez', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const dir = new URL('../data/urun-metin/', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const t = readFileSync(new URL(f, dir), 'utf8');
    for (const re of [/kavelata/i, /rüzgar/i, /imkan/i, /\d ?lt\/dak/i, /otomotiv/i]) assert.doesNotMatch(t, re, `${f} ${re}`);
  }
  for (const m of JSON.parse(readFileSync(new URL('../data/marine-outboards.json', import.meta.url), 'utf8'))) {
    const kg = Number(/[\d,]+/.exec(m.specs?.['Ağırlık'] || '')?.[0].replace(',', '.'));
    if (/tek kişi/.test(m.description)) assert.ok(kg < 40, `${m.brand} ${m.code}: ${kg} kg`);
  }
});
