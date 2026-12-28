// Marintek ürünlerinin sitede gösterilen metni: tedarikçinin cümleleri yayınlanmaz. Kaynaktan yalnız olgular (ölçü, güç, malzeme gibi
// "Ad: değer" satırları, çeşit özellikleri, uyum bilgisi) alınır; cümleler bu dosyada kurulur: ürün türü + marka + türüne göre anlamlı
// değerler, çeşit bilgisi ve alt gruba göre bir seçim cümlesi (data/alt-secim.json; ürün koduna göre üçünden biri). Özgün yazılmış metin
// (data/urun-metin ya da lib/rewrite.js) varsa bunun yerine o gösterilir. Saf modül.
import SECIM from '../../data/alt-secim.json' with { type: 'json' };
import { fixDots } from './marintek.js';
import { bicimAd, bicimDeger, bicimUrun } from './bicim.js';
import { ogut } from './ogut.js';
import { olculer } from './olcu.js';
import { yazimUrun } from './yazim.js';
import { duzeltOzellik, cesitMetni } from './cesit-duzelt.js';
import { baslikTuru, tamlayan } from './tr-ek.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pick = (list, key) => {
  let h = 7;
  for (const c of String(key)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return list[h % list.length];
};
const low = (s) => String(s || '').toLocaleLowerCase('tr-TR');
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const tidy = (s) => fixDots(String(s || '')).replace(/^(?:[•·▪●*]|[-–]\s?(?=\d+ mm|\D)|o\s(?=[A-ZÇĞİÖŞÜ\d]))\s*/u, '').replace(/\s+([.,;:])/g, '$1').replace(/\s+/g, ' ').trim();

const LABEL_NO = /^(not|uyarı|dikkat|başlıca|özellik|teknik|örnek|bkz|http)/i;
/** "Ad: değer" satırı → [ad, değer] ya da null. */
export function factLine(line) {
  const m = /^([^:.!?]{2,38}):\s*(\S.{0,88})$/u.exec(tidy(line));
  if (!m || LABEL_NO.test(m[1]) || /^\d/.test(m[1]) || /[.!?]\s+\S/.test(m[2])) return null;
  const v = m[2].replace(/[.;,]$/, '').trim();
  return v && m[1].split(' ').length <= 5 ? [cap(m[1].trim()), v] : null;
}

/** Üründen olgular: { specs: [[ad, değer]], fit: [uyum satırı], points: [kısa bilgi] } (tekrarsız, Türkçe biçimde). */
export function marintekFacts(p, v) {
  const specs = new Map();
  const add = (k, x) => {
    const key = cap(bicimAd(k));
    const id = low(key);
    if (key && x && ![...specs.keys()].some((q) => low(q) === id)) specs.set(key, bicimDeger(key, x));
  };
  // Çeşidin kendi gerilimi varsa sayfanın genel "Voltaj" satırı alınmaz (24 V çeşitte "Voltaj: 12 V" yazmasın).
  const own = (v.attrs || []).some(([k]) => /^(volt|v)$/i.test(k));
  // Kaynakta "Kırılma Yükü" adıyla verilen değer açıklamada çalışma yükü olarak geçiyorsa çalışma yüküdür (düşük ve güvenli olan esas alınır).
  const working = (p.desc || []).map((l) => /çalışma yükü:? ([\d.,]+ ?kg)(?!\p{L})/iu.exec(l)?.[1]).find(Boolean);
  for (const [k, x] of [...(v.attrs || []), ...(p.props || []).filter(([k]) => !(own && /^voltaj$/i.test(k)))]) {
    // Çelişen dönüş yönü gösterilmez: LH sol, RH sağ demektir ("Sağ (LH)").
    if (/^dönüş/iu.test(k) && /sağ.*\bLH\b|sol.*\bRH\b/iu.test(x)) continue;
    add(/^kırılma yükü$/iu.test(k) && working && bicimDeger(k, x) === working ? 'Çalışma Yükü' : k, x);
  }
  const fit = [];
  const points = [];
  for (const raw of p.desc || []) {
    const f = factLine(raw);
    if (f) {
      if (specs.size < 24) add(f[0], f[1]);
      continue;
    }
    const t = tidy(raw).replace(/[.]$/, '');
    const words = t.split(' ').length;
    if (t.length <= 100 && !/[.!?]\s+\S/.test(t) && /\b(serisi|seri|model\w*|için|uyumlu)$/iu.test(t) && /\d/.test(t)) fit.push(cap(t));
    // Kısa bilgi: yalnız sayı taşıyan madde parçaları ("12'li paket"); tanıtım sözü alınmaz.
    else if (/\d/.test(t) && !/[.!?]\s*$/.test(raw) && t.length >= 6 && t.length <= 52 && words <= 7 && !/[:.!?]/.test(t) && !/(dır|dir|dur|dür|tır|tir|tur|tür|ır|ir|ar|er)$/iu.test(t)) points.push(cap(t));
  }
  // Cümle içinde geçen ölçü, voltaj ve güç de tabloya girer (Emre'nin kararı, 2026-12-26: eksik bilgiler tamamlansın).
  // Zincir ürünleri Emre'nin kararıyla olduğu gibi kalır: cümleden değer eklenmez.
  if (Array.isArray(p.desc) && !/zincir/iu.test(`${p.title || ''} ${(p.crumbs || []).map((c) => `${c.mt || ''} ${c.name || ''}`).join(' ')}`)) for (const [k, x] of olculer(p.desc.filter((l) => !factLine(l)), [...specs.keys(), ...(p.variants || []).flatMap((q) => (q.attrs || []).map(([a]) => a))], { title: p.title, values: (p.variants || []).flatMap((q) => (q.attrs || []).map(([, x]) => x)) })) if (specs.size < 24) add(k, x);
  const uniq = (a, n) => [...new Set(a)].slice(0, n);
  return { specs: [...specs], fit: uniq(fit, 5), points: uniq(points, 6) };
}

// Cümlede kullanılan özellikler: [özellik adı, cümledeki söyleniş, çıplak sayıya eklenecek birim]. Sıra önceliktir.
const SAY = [
  [/^(?:çalışma )?(?:voltajı?|volt|gerilimi?)$/, 'çalışma gerilimi', 'V'],
  [/^motor gücü$/, 'motor gücü', null],
  [/^(?:watt|güç|maksimum güç)$/, 'gücü', 'W'],
  [/^(?:amper|amp|amperaj)$/, 'akım değeri', 'A'],
  [/^(?:hacim|litre)$/, 'hacmi', 'L'],
  [/^kapasite$/, 'kapasitesi', null],
  [/^iç (?:ø|çap)$/, 'iç çapı', null],
  [/^dış (?:ø|çap)$/, 'dış çapı', null],
  [/^(?:ø|çap)$/, 'çapı', null],
  [/^halat (?:ø|çapı)$/, 'uygun halat çapı', null],
  [/^hortum (?:ø|çapı)$/, 'hortum çapı', null],
  [/^uygun boru (?:ø|çapı)$/, 'uygun boru çapı', null],
  [/^uygun hortum (?:ø|çapı)$/, 'uygun hortum çapı', null],
  [/^şaft (?:ø|çapı)$/, 'şaft çapı', null],
  [/^diş(?: ø| \(bspp\))?$/, 'diş ölçüsü', null],
  [/^(?:zincir|kavaleta)$/, 'uygun zincir ölçüsü', 'mm'],
  [/^açık boy$/, 'açık boyu', null],
  [/^kapalı boy$/, 'kapalı boyu', null],
  [/^strok$/, 'stroku', null],
  [/^boy$/, 'boyu', null],
  [/^uzunluk$/, 'uzunluğu', null],
  [/^(?:en|genişlik)$/, 'eni', null],
  [/^yükseklik$/, 'yüksekliği', null],
  [/^derinlik$/, 'derinliği', null],
  [/^(?:ebat|ölçü|boyutlar)$/, 'ölçüsü', null],
  [/^basamak(?: sayısı)?$/, 'basamak sayısı', ''],
  [/^itme kuvveti$/, 'itme kuvveti', null],
  [/^ağırlık$/, 'ağırlığı', null],
  [/^çeker$/, 'çekeri', null],
  [/^(?:maksimum )?çalışma yükü$/, 'çalışma yükü', null],
  [/^(?:kırılma|kopma) yükü$/, 'kopma yükü', null],
  [/^(?:materyal|malzeme)$/, 'malzemesi', null],
  [/^beden$/, 'bedeni', ''],
  [/^uygun tekne boyu$/, 'uygun tekne boyu', 'm'],
  [/^uygun panel kalınlığı$/, 'uygun panel kalınlığı', null],
  [/^renk$/, 'rengi', null],
];
const MATERIAL = SAY.findIndex(([, s]) => s === 'malzemesi');
const ELECTRIC = /elektr|havalandirma|sintine|motor|irgat|pervane|hidrofor|pompa|buz|dondurucu/;
const softLow = (s) => s.replace(/(?<!\p{L})\p{Lu}\p{Ll}+(?!\p{L})/gu, low);
const NUMBER = /^[\d.,/x ~-]*\d$/;

/** Cümleye girecek değerler: ["boyu 16,5 cm", "ağırlığı 26 g", …] (en çok 4). */
function sayFacts(specs, place, title) {
  const out = [];
  for (const [k, x] of specs) {
    const m = /^(.*?)\s*\(([^()]+)\)$/.exec(k);
    const unit = m && /^(?:mm|cm|m|kg|g|L|W|V|A|kW|HP|adet|litre)$/.test(m[2]) ? m[2] : null;
    const base = low(unit ? m[1] : k);
    // Misinada "Boy 0,20 mm" kalınlıktır; adı düzeltilmiş çeşitte de aynı cümle kurulur.
    const i = SAY.findIndex(([re]) => re.test(base === 'kalınlık' && place.subgroup === 'misina' ? 'boy' : base));
    if (i < 0 || x.length > 32 || /[:;…]|\.\s/.test(x) || /^(?:-|yok|var)$/i.test(x)) continue;
    let [, say, bare] = SAY[i];
    let val = x;
    if (NUMBER.test(x)) {
      const u = unit || bare;
      if (say === 'rengi') say = 'renk kodu';
      else if (say === 'boyu' && !u) {
        if (!/^(?:igne|firdondu|capari)$/.test(place.subgroup || '')) continue;
        say = 'numarası';
      } else if (u === null) continue;
      if (u) val = `${x} ${u}`;
    } else if (say === 'rengi' && !/\p{L}{3}/u.test(x)) say = 'renk kodu';
    else if (say === 'rengi' || say === 'malzemesi') val = softLow(x);
    if (say === 'boyu' && place.subgroup === 'misina' && / mm$/.test(val)) say = 'kalınlığı';
    if (say === 'boyu' && /\dx\d/.test(val)) say = 'ölçüsü';
    if (out.some((o) => o.say === say)) continue;
    out.push({ i, say, val });
  }
  // Başlıkta virgülle yazılmış malzeme ("…, AISI 316 paslanmaz çelik").
  const mat = /,\s*((?:AISI ?3(?:04|16)L? )?(?:paslanmaz çelik|plastik|alüminyum|bronz|pirinç|naylon))(?=$|[,.]| - )/iu.exec(title)?.[1];
  if (mat && !out.some((o) => o.say === 'malzemesi')) out.push({ i: MATERIAL, say: 'malzemesi', val: /^AISI/i.test(mat) ? mat : low(mat) });
  const electric = ELECTRIC.test(`${place.group} ${place.subgroup || ''}`);
  const rank = (o) => (!electric && o.i < 4 ? o.i + 20.5 : o.i);
  // "motor gücü 700 W, gücü 700 W": aynı bilgi iki kez yazılmaz.
  const drop = out.some((o) => o.say === 'motor gücü') ? 'gücü' : null;
  return out.filter((o) => o.say !== drop).sort((a, b) => rank(a) - rank(b)).slice(0, 4).map((o) => `${o.say} ${o.val}`);
}

/** Kitap olguları: dil, sayfa sayısı, kapak, basım yılı (yalnız künye satırlarında yazanlar). */
export function bookFacts(p, place) {
  const lines = (p.desc || []).slice(0, 4).filter((l) => l.length <= 160).join(' | ');
  const title = `${p.title || ''} | ${lines}`;
  const pages = /(\d{2,4})\s*(?:pages|sayfa)/iu.exec(title)?.[1];
  const cover = /paperback|softcover|ciltsiz/iu.test(title) ? 'Karton kapak' : /hardcover|hardback|sert kapak/iu.test(title) ? 'Sert kapak' : null;
  const year = /(?<!\d)((?:19[5-9]|20[0-3])\d)(?!\d)/.exec(lines)?.[1];
  return [['Dil', place.subgroup === 'ingilizce' ? 'İngilizce' : 'Türkçe'], ['Sayfa sayısı', pages], ['Kapak', cover], ['Basım yılı', year]].filter(([, x]) => x);
}
const bookSentence = (specs) => {
  const s = Object.fromEntries(specs);
  const rest = [s['Sayfa sayısı'] && `${s['Sayfa sayısı']} sayfadır`, s.Kapak && `${low(s.Kapak)}lıdır`].filter(Boolean).join(' ve ');
  return [`Bu kitap ${s.Dil}dir${s['Basım yılı'] ? `, basım yılı ${s['Basım yılı']}` : ''}.`, rest && `${cap(rest)}.`].filter(Boolean).join(' ');
};

/** Söyleyişi tanımlı olmayan ama birimi olan değerler: ["spiral boyu 20 ft/6,10 m", …] (en çok 3). */
const otherFacts = (specs) =>
  specs
    .map(([k, x]) => {
      const m = /^(.*?)\s*\((mm|cm|m|kg|g|L|W|V|A)\)$/.exec(k);
      return [low(m ? m[1] : k).replace(/ ø$/, ' çapı').replace(/^(iç|dış)$/, '$1 ölçü'), m && NUMBER.test(x) ? `${x} ${m[2]}` : x];
    })
    .filter(([k, x]) => /^[\p{L} ]*\p{L}{3}[\p{L} ]*$/u.test(k) && k.split(' ').length <= 4 && !/model|^\p{L} |^uygun (?!hortum|egzoz hortumu|boru|halat|kapı|motor gücü)/u.test(k) && x.length <= 36 && /\d ?(?:mm|cm|m|kg|g|L|W|V|A|kW|HP|ft|lb|bar|psi|litre|derece)(?![\p{L}])/u.test(x) && !/[:;…]|\.\s/.test(x))
    .slice(0, 3)
    .map(([k, x]) => `${k} ${x}`);

// Çeşitlerin değişen özelliği → "boyları ve renkleri".
const PLURAL = [
  [/^renk/, 'renkleri'], [/^(?:boy|uzunluk|açık boy)/, 'boyları'], [/^beden|numara/, 'bedenleri'], [/ø|çap/, 'çapları'], [/^(?:ebat|en|a|b|c|d|l|yükseklik)$/, 'ölçüleri'], [/volt|gerilim/, 'gerilim seçenekleri'],
  [/watt|güç|gücü/, 'güç seçenekleri'], [/^amp/, 'akım değerleri'], [/^ağırlık/, 'ağırlıkları'], [/hacim|litre/, 'hacimleri'], [/kapasite/, 'kapasiteleri'], [/^model/, 'modelleri'], [/^basamak/, 'basamak sayıları'],
];
function variantSentence(p, v) {
  const vs = (p.variants || []).filter((x) => x.cur || x.tl > 0);
  if (vs.length < 2) return '';
  const val = (x, k) => (x.attrs || []).find(([q]) => q === k)?.[1] ?? '';
  const keys = [...new Set(vs.flatMap((x) => (x.attrs || []).map(([k]) => k)))].filter((k) => new Set(vs.map((x) => val(x, k))).size > 1);
  const names = [];
  for (const k of keys) {
    const n = PLURAL.find(([re]) => re.test(low(k).replace(/\s*\([^)]*\)/g, '').trim()))?.[1];
    if (n && !names.includes(n)) names.push(n);
  }
  if (!names.length) return pick(['Ürünün diğer seçenekleri de bu sayfadadır.', 'Diğer seçenekler için sayfadaki listeye bakın.'], `${v.sku}v`);
  const list = names.slice(0, 2).join(' ve ');
  return pick([`Farklı ${list} aynı sayfadan seçilebilir.`, `Diğer ${list} için sayfadaki listeye bakın.`, `Aynı ürünün farklı ${list} bu sayfada bir aradadır.`], `${v.sku}v`);
}

// Model adıyla yazılan ana ürünler: türü alt grubun adıdır ("Quick HECTOR. Tambursuz model" → ırgat).
const WHOLE = { irgat: /tambur|capstan|makaralı|genius/iu, buzdolabi: /buzdolabı/iu };

/** Sitede gösterilen metin: { html, short, specs }. name: ürünün sitedeki adı; place: { group, subgroup }. */
export function marintekText(raw, variant, name, place) {
  const p = bicimUrun(yazimUrun(raw));
  const v = bicimUrun(yazimUrun({ variants: [variant] })).variants[0];
  const book = place.group === 'tekne-kitap';
  const facts0 = book ? { specs: bookFacts(p, place), fit: [], points: [] } : marintekFacts(p, v);
  const { fit, points } = facts0;
  // Çeşidin kendi değeri aile sayfasınınkinden önce gelir (data/cesit-duzelt.json): cümle, özet ve tablo aynı değeri verir.
  const specs = duzeltOzellik(facts0.specs, v.sku);
  const secim = SECIM[`${place.group}/${place.subgroup || 'diger'}`] || SECIM[`${place.group}/diger`];
  const base = String(name).split(' - ')[0];
  const brand = String(p.brand || '').trim();
  const noun = book ? 'kitap' : baslikTuru(p.title || base, secim ? [secim.tur] : [], brand) || (WHOLE[place.subgroup]?.test(p.title || '') ? secim.tur : null);
  const type = noun || 'ürün';
  const facts = sayFacts(specs, place, p.title || base);
  let intro = '';
  let short0 = facts.slice(0, 3).join(', ');
  if (book) {
    intro = bookSentence(specs);
    short0 = [specs[0][1], ...specs.slice(1).map(([k, x]) => (k === 'Sayfa sayısı' ? `${x} sayfa` : k === 'Kapak' ? low(x) : `${low(k)} ${x}`))].join(', ');
  } else if (facts.length) {
    const f = facts.join(', ');
    intro = brand
      ? pick([`${brand} markalı bu ${tamlayan(type)} ${f}.`, `Bu ${brand} ${noun ? tamlayan(type) : 'ürününün'} ${f}.`, `Bu ${type} ${brand} markasını taşır. ${cap(f)}.`], v.sku)
      : `Bu ${tamlayan(type)} ${f}.`;
  } else {
    const extra = otherFacts(specs);
    if (extra.length) intro = `Bu ${brand ? `${brand} ` : ''}${noun || (brand ? 'ürünü' : 'ürün')} için verilen değerler: ${extra.join(', ')}.`;
    else if (brand && !noun) intro = `Bu ürün ${brand} markasını taşır, ürün kodu ${v.sku}.`;
    else if (brand) intro = pick([`Bu ${type} ${brand} markasını taşır.`, `Ürün kodu ${v.sku} olan bu ${type} ${brand} markalıdır.`, `${brand} markalı ${type}, ürün kodu ${v.sku}.`], v.sku);
    else intro = `Bu ${tamlayan(type)} ürün kodu ${v.sku}.`;
    short0 = extra.length ? extra.slice(0, 2).join(', ') : '';
  }
  // Öğüt kaynağın kendi başlığına göre seçilir: yazım düzeltmesi "Seçerken" cümlesini değiştirmesin.
  const own0 = raw.title !== p.title && !book ? baslikTuru(raw.title || '', secim ? [secim.tur] : [], brand) || noun : noun;
  const advice = ogut(place, raw.title || base, own0, v.sku);
  // Aksesuar ve parçada ana ürünün cümleleri yazılmaz; öğüt aynı kalır.
  const kendi = cesitMetni(v.sku);
  if (kendi) return { html: `${kendi.html}<h2>Seçerken</h2><p>${esc(advice)}</p>`, short: `<p>${esc(kendi.short)}</p>`, specs };
  const check = fit.length ? 'Sipariş vermeden önce teknenizdeki parçanın marka ve model numarasını aşağıdaki uyum bilgisiyle karşılaştırın.' : '';
  const first = [intro, variantSentence(p, v)].filter(Boolean).join(' ');
  let html = [first, check].filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('');
  if (fit.length) html += `<h2>Uyum bilgisi</h2><ul>${fit.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const own = points.filter((x) => !low(name).includes(low(x)) && !low(x).includes(low(name)));
  if (own.length) html += `<h2>Kısa bilgiler</h2><ul>${own.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  // Başlık, cümlenin bu ürünün özelliği değil genel seçim öğüdü olduğunu gösterir.
  html += `<h2>Seçerken</h2><p>${esc(advice)}</p>`;
  const what = noun || (brand ? 'ürünü' : base);
  const head = brand && !low(what).includes(low(brand)) ? `${brand} ${what}` : cap(what);
  html = html.replace(/(?<!\.)\.\.(?=<| )/g, '.');
  const short = `<p>${esc(short0 ? `${head}: ${short0}.` : `${base}${base.includes(v.sku) ? '' : `, ürün kodu ${v.sku}`}.`)}</p>`;
  const virgul = (x) => x.replace(/(?<=\p{L})\.,/gu, ',');
  return { html: virgul(html), short: virgul(short), specs };
}
