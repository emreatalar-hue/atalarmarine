// Kaynak cümlelerinin içindeki ölçü ve elektrik değerleri (saf): "Boy 15cm." → Boy: 15 cm; "12V/10W." → Voltaj: 12 V, Güç: 10 W.
// Yalnız kaynakta yazan değer alınır. Aynı türden iki farklı değer varsa (hangisinin bu ürüne ait olduğu belli değildir) hiçbiri alınmaz.
import { bicimMetin } from './bicim.js';

const N = '\\d+(?:[.,]\\d+)?';
const LEN = '(?:mm|cm|mt|m|metre)(?![\\p{L}²³]|\\s?/)';
const RANGE = `${N}(?:\\s?[-–/]\\s?${N})?`;
const NOT = '(?<![\\p{L}\\d.,/x×Ø-])';
// Etiketli ölçüler: [özellik adı, etiket kalıbı]. Uzun etiket önce gelir; alınan bölüm metinden düşülür.
const LABELS = [
  ['Montaj Deliği Ø', '(?:montaj|kesim|gömme) (?:deliği?|çapı)(?: çapı)?\\s?:?\\s?Ø?|delik\\s?(?:çapı|Ø)\\s?:?\\s?Ø?', LEN],
  ['Dış Ø', 'dış\\s?(?:Ø|çapı?)\\s?:?', LEN],
  ['İç Ø', 'iç\\s?(?:Ø|çapı?)\\s?:?', LEN],
  ['Montaj Derinliği', 'montaj derinliği\\s?:?', LEN],
  ['Maksimum Halat Ø', 'maksimum halat (?:çapı|Ø)\\s?:?\\s?Ø?', LEN],
  ['Makara Ø', 'makara (?:çapı|Ø)\\s?:?', LEN],
  ['Flanş Ø', 'flanş\\s?(?:çapı|Ø)\\s?:?', LEN],
  ['Kablo Uzunluğu', 'kablo (?:boyu|uzunluğu)\\s?:?', LEN],
  ['Derinlik', '(?:derinliği?)\\s?:?', LEN],
  ['Yükseklik', '(?:yüksekliği?)\\s?:?', LEN],
  ['Genişlik', '(?:genişliği?)\\s?:?', LEN],
  ['Uzunluk', '(?:uzunluğu?)\\s?:?', LEN],
  ['Kalınlık', '(?:kalınlığı?)\\s?:?', LEN],
  ['Paso Boyu', 'paso boyu\\s?:?', LEN],
  ['Raf Boyu', 'raf boyu\\s?:?', LEN],
  ['Şaft Boyu', 'şaft boyu\\s?:?', LEN],
  ['Merdiven Boyu', 'merdiven boyu\\s?:?', LEN],
  ['Boy', '(?:toplam )?boyu?\\s?:?', LEN],
  ['Maksimum Çalışma Yükü', 'maksimum çalışma yükü\\s?:?', '(?:kg|kgf|t)(?!\\p{L})'],
  ['Kırılma Yükü', '(?:kırılma|kopma) yükü\\s?:?', '(?:kg|kgf|t)(?!\\p{L})'],
  ['Maksimum Yük', '(?:maksimum|en fazla) (?:taşıma )?(?:yük|kapasitesi?)\\s?:?', '(?:kg|kgf|t)(?!\\p{L})'],
  ['Ağırlık', 'ağırlığı?\\s?:?', '(?:kg|gr|g)(?!\\p{L})'],
  ['Hacim', '(?:hacmi?|(?:toplam )?kapasitesi?)\\s?:?', '(?:lt|litre|L|ml)(?!\\p{L}|\\s?/)'],
  ['Maksimum Basınç', 'maksimum (?:çalışma |kullanım )?basınc?[çı]?ı?\\s?:?', '(?:bar|psi)(?!\\p{L})'],
];
// Bu etiketler başka bir parçaya ait olabilir ("kablo derinliği", "kapalı halde boyu"): önünde sözcük varsa alınmaz.
const BARE = new Set(['Derinlik', 'Yükseklik', 'Genişlik', 'Uzunluk', 'Kalınlık', 'Boy', 'Ağırlık']);
const PART = { hortum: 'Hortum Ø', paso: 'Paso Ø', şaft: 'Şaft Ø', mil: 'Mil Ø', halat: 'Halat Ø', boru: 'Boru Ø', kadran: 'Kadran Ø' };
const wordBefore = (t, i) => /(\p{L}+)\s*$/u.exec(t.slice(Math.max(0, i - 40), i))?.[1]?.toLocaleLowerCase('tr-TR') || '';
const DIM = `(?:mm|cm|m)(?![\\p{L}²³]|\\s?/)`;
const BOX = new RegExp(`${NOT}(Ø\\s?)?(${N}(?:\\s?(?:mm|cm))?(?:\\s?[x×]\\s?${N}(?:\\s?(?:mm|cm))?){1,2})\\s?${DIM}`, 'giu');
const VOLT = new RegExp(`${NOT}${RANGE}\\s?V(?:\\s?(?:AC\\s?/\\s?DC|DC\\s?/\\s?AC|DC|AC|D\\.C|A\\.C))?(?:\\s?/\\s?${N}\\s?V(?:\\s?(?:DC|AC|D\\.C|A\\.C))?)?(?!\\p{L}|\\d)`, 'gu');
const WATT = new RegExp(`(?<![\\p{L}\\d.,x×-])(${RANGE})\\s?W(?!\\p{L}|\\d)`, 'gu');
const DIA = new RegExp(`Ø\\s?(${RANGE})\\s?${DIM}`, 'giu');
const BOAT = /(\d+)\s?(?:mt?|metre)'?[yi]?e? kadar(?: olan)? (?:tekne|yat)/giu;

// Ürünün kendisini değil başka parçayı, koşulu ya da örneği anlatan cümle parçaları.
const OTHER = /örneğin|toplam olarak|daha az tüket|örn\.|gibi|yaklaşık olarak|dahil değil|ayrıca|opsiyonel|isteğe bağlı|seçenek|modeli için|ürün(?:ler)? arası|mesafe|uzağa|aralık/iu;
const norm = (s) => bicimMetin(s.replace(/\s*[×x]\s*/g, ' x ').replace(/,$/, '').trim()).replace(/(\d) (?:metre|mt)$/, '$1 m');
const one = (list) => {
  const u = [...new Set(list.map((x) => x.toLowerCase()))];
  return u.length === 1 ? list[0] : null;
};

// Ürünün parçasına, kutudan çıkana ya da takıldığı yere ait ölçü (başlıkta aynı sözcük yoksa ürünün ölçüsü sayılmaz).
const PARCA = ['vida', 'bayrak', 'hortum', 'elyaf', 'kanca', 'taban', 'plaka', 'hatch', 'sineklik', 'bayonet', 'etiket', 'pencere', 'delik', 'deliğ', 'kesim', 'boru', 'direk', 'direğ', 'alan', 'braket', 'sigorta', 'profil', 'kapak', 'kapağ', 'ekran'];
const low = (x) => String(x || '').toLocaleLowerCase('tr-TR');
/** Eşleşmenin içinde durduğu cümle parçası. */
const piece = (t, i) => {
  const a = Math.max(t.lastIndexOf('¶', i), t.lastIndexOf('. ', i)) + 1;
  const ends = [t.indexOf('¶', i), t.indexOf('. ', i)].filter((x) => x > 0);
  return low(t.slice(a, ends.length ? Math.min(...ends) : t.length));
};

/**
 * Açıklama satırlarından [[ad, değer]]. known: üründe zaten bulunan özellik adları (aynı konudaki değer eklenmez). title: ürün başlığı;
 * values: çeşitlerin özellik değerleri (içinde volt ya da watt geçiyorsa cümledeki genel değer alınmaz: çeşidinki geçerlidir).
 */
export function olculer(desc, known = [], { title = '', values = [] } = {}) {
  const name0 = low(title);
  // Ürünün kendi türü başlığın sonundadır ("Seyir feneri direği"); "bayrak seti için çanta" bayrak değildir.
  const kind = name0.split(/[,.(]| - /)[0].trim().split(/\s+/).slice(-2).join(' ');
  const partOf = (m) => /tamir (?:kiti|seti)/u.test(name0) || PARCA.some((w) => piece(t, m.index).includes(w) && !kind.includes(w));
  const own = `${title} ¶ ${values.join(' ¶ ')}`;
  const ownV = /\d\s?(?:V|volt)(?!\p{L})/iu.test(own);
  const ownW = /\d\s?(?:k?W|watt)(?!\p{L})/iu.test(own);
  const has = (re) => known.some((k) => re.test(k));
  const lines = (desc || []).flatMap((l) => String(l).split(/(?<=[^\d\s]{2}[.;]|\d(?:mm|cm|V|W|A|kg|m)[.;])\s+/u)).filter((l) => l.length <= 260 && !OTHER.test(l));
  let t = lines.join(' ¶ ');
  const out = [];
  for (const [name, label, unit] of LABELS) {
    const re = new RegExp(`(?<!\\p{L})(?:${label})\\s?(Ø?\\s?${RANGE}\\s?${unit})`, 'giu');
    const all = [...t.matchAll(re)];
    if (BARE.has(name) && all.some((m) => wordBefore(t, m.index))) continue;
    if (['İç Ø', 'Dış Ø'].includes(name) && all.some(partOf)) continue;
    if (name === 'Montaj Deliği Ø' && all.some((m) => wordBefore(t, m.index) === 'iç')) continue;
    // "2,000 kg" İngilizce binlik yazımıdır (2.000 kg).
    const hits = all.map((m) => norm(m[1].replace(/Ø/i, '').replace(/(?<![\d.,])([1-9]\d{0,2}),(\d{3})(?=\s?kg)/giu, '$1.$2')));
    if (!hits.length) continue;
    t = t.replace(re, ' ');
    const v = one(hits);
    const first = name.split(' ')[0].toLocaleLowerCase('tr-TR');
    if (v && !known.some((k) => k.toLocaleLowerCase('tr-TR').startsWith(first) || (name === 'Boy' && /uzunluk/iu.test(k)) || (name === 'Uzunluk' && /^boy/iu.test(k)))) out.push([name, v]);
  }
  const boxes = [...t.matchAll(BOX)];
  const box = boxes.some(partOf) || boxes.some((m) => /sigorta dahil/u.test(piece(t, m.index))) || boxes.some((m) => /\dmm|\d mm/iu.test(m[0]) && /\d\s?cm/iu.test(m[0])) || boxes.some((m) => /^(?:montaj|kesim|delik|deliği|taban|ambalaj|paket|kutu|ped|cam|ızgara|platform)$/u.test(wordBefore(t, m.index))) ? null : one(boxes.map((m) => norm(m[0])));
  if (box && !has(/ebat|ölçü|boyut|^boy|genişlik|^en$|^en /iu)) out.push(['Ölçü', box]);
  t = t.replace(BOX, ', ');
  const dias = [...t.matchAll(DIA)];
  const dia = one(dias.map((m) => norm(m[0].replace(/Ø\s?/i, ''))));
  // "Ø 44 mm boru", "(Ø 95 mm) montaj", "Ø 35 mm kürekler için": ürünün kendi çapı değildir.
  const lone = !dias.some((m) => partOf(m) && !PART[wordBefore(t, m.index)]) && dias.every((m) => /^\s*(?:$|[.,;¶)]|[x×h]\b|yük|boy|derin)/iu.test(t.slice(m.index + m[0].length)) && !/\(\s*$/.test(t.slice(0, m.index)));
  if (dia && lone && !has(/Ø|çap/iu) && !out.some(([k]) => /Ø/.test(k))) {
    const w = wordBefore(t, dias[0].index);
    if (!w || PART[w]) out.push([PART[w] || 'Ø', dia]);
  }
  const volts = [...t.matchAll(VOLT)];
  const volt = one(volts.map((m) => norm(m[0]).replace(/([DA])\.C/g, '$1C')));
  // "12 veya 24 V", "8 ile 30 V arası" (tek sayı alınmış olur); kumanda kontağı, yalıtım dayanımı ve USB çıkışı ürünün besleme gerilimi değildir.
  const seri = volts.some((m) => /^\s?(?:seri|model)/iu.test(t.slice(m.index + m[0].length))); // "910V Serisi"
  const half = volts.some((m) => /\d\s?V?\s?(?:veya|ya da|yada|ile|ve|,|-|–)\s*$/iu.test(t.slice(0, m.index)));
  const alien = volts.some((m) => /kontak|kumanda|yalıtım|izolasyon|dayanım|usb|çakmak soket|(?<!\p{L})pil(?!\p{L})/iu.test(piece(t, m.index)));
  if (volt && !ownV && !/usb/iu.test(title) && !half && !seri && !alien && !has(/volt|gerilim|^v$/iu) && !/dahili|gece aydınlat|kompansatör|adaptör/iu.test(t) && !volts.some((m) => /^\s?(?:sistem|batarya|akü|çıkış|invertör)/iu.test(t.slice(m.index + m[0].length)))) {
    const at = volts[0];
    const max = /ma(?:x|ks|ksimum)\.?[\s¶]*(?:voltajı?|çalışma voltajı|gerilimi?)?\s?:?[\s¶]*(?:AC\s?\/\s?DC)?\s*$/iu.test(t.slice(0, at.index)) || /^\s?['’´]?\p{Ll}{1,3}\s+kadar/iu.test(t.slice(at.index + at[0].length));
    const input = /redres|şarj cihaz|invertör/iu.test(`${title} ${t}`) && /AC$/.test(volt);
    out.push([max ? 'Maksimum Voltaj' : input ? 'Giriş Voltajı' : 'Voltaj', volt]);
  }
  const watts = [...t.matchAll(WATT)];
  const watt = one(watts.map((m) => norm(m[0])));
  // "10W-40" yağ sınıfıdır; "3 W'ın altında", "100W+100W", değiştirilen ya da takılabilecek ampul ve ek ısıtıcı ürünün gücü değildir.
  const notW = watts.some((m) => {
    const after = t.slice(m.index + m[0].length);
    return /^-\d/.test(after) || /[<≤]\s*$/.test(t.slice(0, m.index)) || /^(?:12|24)\s?\//.test(m[0]) || /^\s?['’´‘]?\s?[td][ae]n az/iu.test(after) || /her biri|adet|\d\s?(?:['’]?l[iıuü]\s)?led(?:li)?(?!\p{L})|buz çöz|giriş gücü|anten/iu.test(piece(t, m.index)) || /anten/iu.test(title) || /^\s?\+/.test(after) || /\+\s*$/.test(t.slice(0, m.index)) || /^\s?['’´‘(]?[^.¶]{0,22}(?:altın|daha az|az olup|az tüket)/iu.test(after) || /değiştir|destekle/u.test(piece(t, m.index)) || (/ısıtıcı/u.test(piece(t, m.index)) && !/ısıt/iu.test(title));
  });
  if (watt && !ownW && !notW && !watts.some((m) => /ampul/u.test(piece(t, m.index)) && /ayrıca|maks|en fazla|kadar/u.test(piece(t, m.index))) && !has(/watt|güç|gücü|enerji tüketimi/iu) && !watts.some((m) => /^[^.¶]{0,60} için/u.test(t.slice(m.index)) || /[\d]\s?[x×]\s*$/.test(t.slice(0, m.index)))) out.push(['Güç', watt]);
  const boat = one([...t.matchAll(BOAT)].map((m) => m[1]));
  const upTo = new Set([...t.matchAll(/(\d+)\s?(?:mt?|metre)'?[yi]?e? kadar/giu)].map((m) => m[1]));
  if (boat && upTo.size < 2 && !has(/tekne boyu/iu)) out.push(['Uygun Tekne Boyu', `${boat} m'ye kadar`]);
  return out;
}
