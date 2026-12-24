// Marintek değerlerinin Türkçe biçimi (saf): ondalık virgül, sayı ile birim arasında boşluk, birimin doğru yazımı, kesme işareti.
// "2.8 KG" → "2,8 kg"; "4.5cm" → "4,5 cm"; "12V" → "12 V"; "15 kg´a" → "15 kg'a". Model ve parça kodlarına dokunulmaz ("F20A", "47.26.126",
// "CVB 10.10", "1210-0001-P", "RC 7250-1.5"): birimi olmayan ondalık sayı yalnız ölçü adı taşıyan özellikte ("Ø (mm)", "Watt") çevrilir.
// Birimli tam sayıya binlik nokta konur ("2500 kg" → "2.500 kg"); birimsiz sayı kod ya da yıl olabilir, dokunulmaz. Tüm işlevler yinelenebilir: biçimlenmiş metin değişmez.
import { feedTitleCase, isKnownWord } from '../feed-title.js';

// Harf büyüklüğü önemsiz birimler.
const UNITS = {
  mm: 'mm', cm: 'cm', mt: 'm', mtr: 'm', kg: 'kg', kgf: 'kgf', gr: 'g', lb: 'lb', lbs: 'lb', lt: 'L', ltr: 'L', ml: 'ml', hp: 'HP', kw: 'kW', kwh: 'kWh', kva: 'kVA', wh: 'Wh', ah: 'Ah', mah: 'mAh', ma: 'mA',
  hz: 'Hz', khz: 'kHz', mhz: 'MHz', ghz: 'GHz', dbi: 'dBi', psi: 'psi', bar: 'bar', rpm: 'rpm', btu: 'BTU', vdc: 'V DC', vac: 'V AC', feet: 'ft', ft: 'ft', gl: 'galon', gal: 'galon', cc: 'cc',
  'mm²': 'mm²', 'cm²': 'cm²', 'm²': 'm²', 'mm³': 'mm³', 'cm³': 'cm³', 'm³': 'm³', 'mm2': 'mm²', 'cm2': 'cm²', 'm2': 'm²', 'cm3': 'cm³', 'm3': 'm³', 'ad.': 'adet', adet: 'adet', litre: 'litre', metre: 'metre', lm: 'lm', volt: 'V', watt: 'W',
};
// Tek harfli birimler: yalnız bu yazımlar ("Renk 8W" gibi kodlar için özellik adı da denetlenir).
const LETTERS = { V: 'V', v: 'V', W: 'W', w: 'W', A: 'A', L: 'L', l: 'L', g: 'g', m: 'm', N: 'N', K: 'K' };
// Bitişik öneki ürün kodu olan yazımlar ("RF 94A", "ZF 15V").
const CODE_WORD = /(?:^|[^\p{L}])(?:ZF|RF|RC|RM|PNP|XNT)\s$/u;
const PER = { dak: 'dakika', dakika: 'dakika', dk: 'dakika', saat: 'saat', sa: 'saat', sn: 'sn', mt: 'm', m: 'm', h: 'h' };
const words = (o) => Object.keys(o).sort((a, b) => b.length - a.length).map((x) => x.replace('.', '\\.')).join('|');
const NUM = '\\d+(?:[.,]\\d+)?';
const CHAIN = `${NUM}(?:\\s?(?:[x×/~÷–-]|\\s-\\s?)\\s?${NUM})*`;
const PER_RE = `(?:\\s?/\\s?(?:(?:dak|dk|sa|sn)\\.|(?:${words(PER)})(?![\\p{L}\\d])))?`;
// Birimden sonra harf ya da rakam gelmez; öncesinde (Ø dışında) harf, rakam, nokta olmaz.
const MEASURE = new RegExp(`(?<![^\\P{L}Ø]|[\\d.,_])(${CHAIN})(\\s?)((?:(?:${words(UNITS)})(?![\\p{L}\\d²³])|[${Object.keys(LETTERS).join('')}](?![\\p{L}\\d²³]))${PER_RE})`, 'giu');
const RATIO = /(?<![\p{L}\d.,])(\d+)\.(\d+)(?=:\d)/gu;
// "1.400" binlik yazımdır, "0.148" ve "2.8" ondalıktır.
const comma = (s) => s.replace(/(?<![\d.])(\d+)\.(\d+)/g, (m, a, b) => (b.length === 3 && /^[1-9]\d{0,2}$/.test(a) ? m : `${a},${b}`));
const binlik = (s) => s.replace(/(?<![\d.,])\d{4,6}(?![\d.])/g, (m) => m.replace(/\B(?=(\d{3})+$)/g, '.'));

const unitOf = (raw) => {
  const [head, per] = raw.split('/').map((x) => x.trim());
  const u = Object.hasOwn(LETTERS, head) ? LETTERS[head] : head.length > 1 ? UNITS[head.toLowerCase()] : null;
  if (!u) return null;
  const p = per && PER[per.toLowerCase().replace(/\.$/, '')];
  return u + (p ? `/${p}` : '');
};
/** Sayı dizisi kod mu ("31395-2512-3A", "04325-143L", "3500-90A"): tireli bölümler küçükten büyüğe gitmiyorsa ya da baştaki 0 ondalık değilse. */
const isCode = (chain) => {
  if (/(?:^|[^\d.,])0\d/.test(chain)) return true;
  if (/\d{6,}/.test(chain)) return true;
  const parts = chain.split(/(?<=\d)-(?=\d)/);
  if (parts.length > 2) return true;
  if (parts.length < 2) return false;
  const n = (s, re) => Number(re.exec(s)?.[0].replace(',', '.'));
  return !(n(parts[0], /[\d.,]+$/) < n(parts[1], /^[\d.,]+/));
};
// Ölçünün hemen önündeki bitişik metin: boş, yalnız işaret ya da kendisi de bir ölçü olmalı ("S-", "Q401J-112S-" kod öbeğidir).
const PREFIX = new RegExp(`^(?:["'“(\\[~±≈<>≤≥=:;+@/Ø-]*|[("Ø~±]*\\d[\\d.,x×/~"-]*(?:(?:${words(UNITS)}|[VWALgmNK])['"]?)?[-/+@x(=]+Ø?)$`, 'iu');

const AFTER_UNIT = new RegExp(`\\d\\s(?:${words(UNITS)}|[VWALgmNK])\\s?[/-]$`, 'iu');

const quotes = (s) =>
  s
    .replace(/(^|\s)´(\p{L}+)´/gu, '$1"$2"')
    // İnç işareti: 1/2“ · 3¨ · 5/16´´ → "; 1"¼ → 1¼". “2.0” gibi açılmış tırnak kapanışı inç değildir.
    .replace(/([\d¼½¾⅛⅜⅝⅞])\s?(´´|’’|''|[“”¨″˝])/gu, (m, d, q, i) => (/(?:^|[\s(])“[^“”]*$/.test(s.slice(0, i + 1)) ? m : `${d}"`))
    .replace(/(\d)"([¼½¾⅛⅜⅝⅞])/gu, '$1$2"')
    .replace(/"\s?x\s?(?=[\dØ])/g, '" x ')
    .replace(/(?<=[\p{L}\p{N}")])[´`’‘](?=\p{L})/gu, "'")
    // Boşluklu kesme: "mm’ ye" → mm'ye, "8 'li" → 8'li, "kg´ kadar" → kg'a kadar.
    .replace(/(?<=[\p{L}\d])['’´`] (?=(?:y?[aeıiuü]|[dt][ae]n?|[dt][ıiuü]r|l[ıiuü]k?|n?[ıiuü]n)(?!\p{L}))/gu, "'")
    .replace(/(\d) ['’´`](?=l[ıiuüae]k?(?!\p{L}))/gu, "$1'")
    .replace(/kg['’´`] (?=kadar)/g, "kg'a ")
    .replace(/(\d)´(?![\p{L}\d])/gu, '$1 ft')
    .replace(/[“”]([^“”"]{1,60})[“”]/gu, '"$1"');

/** Serbest metin (ürün adı, açıklama satırı): yalnız birimi olan sayılar biçimlenir. */
export function bicimMetin(input) {
  let s = quotes(String(input ?? '')).replace(/(\d)\.\.(?=\d)/g, '$1-').replace(/(\d\s?lt)\.(?=\s?\/)/giu, '$1').replace(/(\d)\s?(?:L|LT)\s+(?=L\/|LT\/)/gi, '$1 ').replace(/\(\s+/g, '(');
  s = s.replace(/(\d)\s?(mm|cm|mt|m)\s?x\s?(?=[\dØ])/giu, (m, d, u) => `${d} ${u.toLowerCase() === 'mt' ? 'm' : u.toLowerCase()} x `);
  s = s.replace(/(?<![\d.,])([1-9]\d{0,2}),000(?=\s?A\b)/g, '$1000');
  s = s.replace(/(?<=\d)\s?V\s?([DA])\.?C\b/giu, (m, k) => ` V ${k.toUpperCase()}C`);
  const measure = (m, chain, gap, unit, i, all) => {
    const u = unitOf(unit);
    if (!u) return m;
    const before = all.slice(0, i);
    const glued = !gap;
    const zero = u.length > 1 && /^0[1-9]$/.test(chain); // "07cm" → 7 cm
    if (!zero && isCode(chain)) return m;
    if (!PREFIX.test(/\S*$/.exec(before)[0]) && !AFTER_UNIT.test(before)) return m;
    if (glued && CODE_WORD.test(before)) return m;
    if (u === 'K' && !(Number(/\d+$/.exec(chain)?.[0]) >= 1000)) return m; // IP 6K, 4K
    if (u === 'L' && glued && /^[23]$/.test(chain)) return m; // "2L Tulum": iki katmanlı kumaş
    if (u === 'N' && glued && /^\s?\p{L}/u.test(all.slice(i + m.length))) return m; // "55N serisi": model adı
    if (zero) return `${chain.slice(1)} ${u}`;
    return `${binlik(comma(chain))} ${u}`;
  };
  // İki geçiş: "230V/50Hz" gibi zincirde ikinci ölçü, birincisi biçimlenince tanınır.
  s = s.replace(MEASURE, measure).replace(MEASURE, measure);
  // Metrik vida: M2.9x13 → M2,9x13. Oranlar: 2.05:1 → 2,05:1. İnç: 5.25" → 5,25".
  s = s.replace(/\bM(\d+)\.(\d+)(?=\s?x\s?\d)/g, 'M$1,$2').replace(/\b(M\d+(?:,\d+)?x\d+)\.(\d+)/g, '$1,$2').replace(RATIO, '$1,$2').replace(/(?<![\p{L}\d.,-])(\d+)\.(\d+)(?=")/gu, '$1,$2');
  // 1050 N(105 kgf) → 1050 N (105 kgf)
  return s.replace(/(\d (?:N|kg|kgf|mm|cm|m|L|g|V|W|A|kW|HP|ft|lb))\((?=\S)/g, '$1 (').replace(/(\d[^()]*\))(?=\p{L}{3})/gu, '$1 ').replace(/[ \t]+/g, ' ').replace(/ +([.,;])(?=\s|$)/g, '$1').replace(/,(?:\s*,)+/g, ',').replace(/^[.,;] +/, '').replace(/(?<!\.)\.\.(?!\.)/g, '.').trim();
}

const UNIT_ONLY = new RegExp(`^(?:${words(UNITS)}|[VWALlgmNK])${PER_RE}$`, 'iu');
const allCaps = (s) => /\p{Lu}{3}/u.test(s) && !/\p{Ll}/u.test(s);
const low = (s) => s.toLocaleLowerCase('tr-TR');
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

/** Özellik adı: "AÇIK BOY (CM)" → "Açık boy (cm)"; "Sarma Hızı (mt/dak.)" → "Sarma Hızı (m/dakika)"; "Paket (Ad.)" → "Paket (adet)". */
export function bicimAd(input) {
  const s = quotes(String(input ?? '')).replace(/\s+/g, ' ').trim();
  const outer = s.replace(/\([^)]*\)/g, ' ');
  const caps = (allCaps(outer) && /\p{L}{4}/u.test(outer)) || /^(?:İÇ|DIŞ|BOY|EN|ÇAP)$/.test(outer.trim());
  const t = caps ? cap(low(s).replace(/ø/g, 'Ø').replace(/\b(pvc|abs|led|aisi)\b/g, (x) => x.toUpperCase()).replace(/\blxwxh\b/, 'LxWxH')) : s;
  return t
    .replace(/\(([^)]*)\)/g, (m, x) => {
      const u = x.trim();
      const known = UNIT_ONLY.test(u) ? unitOf(u) || (u === 'ad.' ? 'adet' : null) : null;
      return known ? `(${known})` : m;
    })
    .replace(/^Mm²$/, 'mm²')
    .replace(/(\d+) Rpm\b/gi, (m, n) => `${binlik(n)} rpm`)
    .replace(/(@\s?\d+)\s?V\b/g, '$1 V')
    .replace(/^A\/h$/, 'Ah')
    .replace(/^Lt$/, 'Hacim');
}

// Değeri kod ya da başka ürünün adı olan özellikler: birimsiz sayıya dokunulmaz.
const CODE_KEY = /model|kod|muadil|parça no|ref|jeneratör|soket|nacra|standart|açıklama|seri/iu;
const UNIT_KEY = /\((?:mm|cm|m|kg|g|L|kW|W|V|A|HP|bar|psi|ft|galon|adet|kgf|lb|m²|cm²|mm²|m³|(?:L|m|m³|galon|kg)\/\p{L}+)\)/u;
const NO_UNIT_KEY = /^(renk|renk kodu|beden|numara|desen)\b|şan[zj]|şazı/iu;
const MEASURE_KEY = /\((?:mm|cm|m|kg|g|L|kW|W|V|A|HP|bar|psi|ft|galon|adet|kgf|lb|m²|cm²|mm²|m³|(?:L|m|m³|galon|kg|mbar)\/\p{L}+)\)|^(?:boy|en|ebat|yükseklik|genişlik|derinlik|dalma|uzunluk|ağırlık|çap|(?:iç|dış) çap|(?:iç |dış )?ø|litre|watt|volt|amp|amper|hp|bar|kg|mm²|hacim|kapasite|minimum|maksimum|maks\.|serbest hava|buz|ah$|[a-p]$|uygun (?:tekne|panel|kapı))/iu;

/** Özellik değeri: birimli sayılar + ölçü adı taşıyan özellikte birimsiz ondalık + tamamı büyük harfli sözcükler ("SARI" → "Sarı"). */
export function bicimDeger(key, value) {
  const k = String(key ?? '');
  let v = String(value ?? '').replace(/\s+/g, ' ').replace(/ +([.,;])(?=\s|$)/g, '$1').trim();
  if (!NO_UNIT_KEY.test(k)) {
    const raw = v;
    v = bicimMetin(v);
    // Model ve kod değerindeki sayıya nokta girmez.
    if (/^(?:model|.*kod)/iu.test(k)) v = v.replace(/(?<![\d.,])(\d{1,3})\.(\d{3})(?![\d.])/g, (m, a, b) => (raw.includes(m) ? m : a + b));
    if (/^amper|amperaj|akım/iu.test(k)) v = v.replace(/^(\d+(?:,\d+)?) ?a$/, '$1 A');
    if (MEASURE_KEY.test(k) && !CODE_KEY.test(k)) v = v.replace(/(?<![^\P{L}Øxh]|[\d.,])(\d+)\.(\d{1,2})(?![\d.]|\p{L}{2})/gu, '$1,$2').replace(/(?<![\d.,])0\.(\d+)(?![\d.])/g, '0,$1');
    if (/lümen/iu.test(k)) v = binlik(v.replace(/^(\d{1,3}),(\d{3})$/, '$1$2'));
    // Birimi adında yazan özellik: "Kopma yükü (kg)" 10600 → 10.600.
    if (UNIT_KEY.test(k) && !CODE_KEY.test(k)) v = binlik(v);
    v = v.replace(/(?<=\d ?(?:kg|g|mm|cm|m|L|ml|V|A|W|kW|HP|lb|bar|psi|dakika|saat))\.$/u, '');
  }
  if (allCaps(v) && !CODE_KEY.test(k) && /^[\p{Lu} /-]+$/u.test(v) && v.split(/[ /-]+/).every((w) => w.length < 3 || (/^renk/iu.test(k) && w.length > 3) || isKnownWord(w))) v = feedTitleCase(v);
  return v;
}

// "Diş Ø" çoğu sayfada "Dış Ø"nin yazım hatasıdır: iç çapı da verilen ya da mm yazılan üründe dış çaptır; gerçek dişler (1/2", 3/8" NPT) kalır.
const outer = (k, v, hasInner) => (/^Diş Ø/.test(k) && (hasInner || /\d ?mm\b/i.test(v)) && !/NPT|BSP/i.test(v) ? k.replace(/^Diş/, 'Dış') : k);
const pairs = (list, hasInner = false) =>
  (list || []).map(([k, v]) => {
    const key = outer(bicimAd(k), String(v), hasInner);
    return [key, bicimDeger(key, v)];
  });
/** Taranmış ürünün gösterilecek kopyası (özellik adları ve değerleri, açıklama satırları). Başlık baseName'de biçimlenir; kod, adres ve fiyat değişmez. */
export const bicimUrun = (p) => {
  const hasInner = [...(p.props || []), ...(p.variants || []).flatMap((v) => v.attrs || [])].some(([k]) => /^İç (?:Ø|Çap)/iu.test(k));
  return {
    ...p,
    props: pairs(p.props, hasInner),
    desc: (p.desc || []).map(bicimMetin),
    variants: (p.variants || []).map((v) => ({ ...v, attrs: pairs(v.attrs, hasInner) })),
  };
};
