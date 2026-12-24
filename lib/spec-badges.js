// Öne çıkan özellikler: ürünün gerçek özelliklerinden (products.attrs) kısa değerliler seçilir. Hiçbir değer uydurulmaz; özellik yoksa liste
// boştur. Saf modül.
const PRIORITY = [
  'Güç', 'Maksimum güç', 'Motor gücü', 'Motor tipi', 'Batarya', 'Akü', 'Voltaj', 'Gerilim', 'Hız', 'Maksimum hız', 'Derinlik', 'Maksimum derinlik',
  'Ekran', 'Ekran boyutu', 'Kapasite', 'Debi', 'Çap', 'Boy', 'Uzunluk', 'Genişlik', 'Malzeme', 'Hacim', 'Taşıma kapasitesi', 'Kişi sayısı', 'Beden',
  'Şaft boyu', 'Marş', 'Kumanda', 'Ağırlık', 'Yakıt', 'Yakıt sistemi', 'Silindir hacmi', 'Renk',
];
const SKIP = /^(marka|model|model kodu|ürün kodu|kod|barkod|gtin|mpn|menşei|garanti)$/;
const norm = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
const RANK = new Map(PRIORITY.map((k, i) => [norm(k), i])); // toLocaleLowerCase pahalıdır: bir kez hesaplanır
const valueOf = (v) => [].concat(v ?? []).map((x) => String(x ?? '').trim()).filter(Boolean).join(', ');

/** → [{ k, v }] en çok `max`; önce bilinen önemli özellikler, sonra kaynaktaki sıra. */
export function specBadges(attrs, max = 6, maxLen = 26) {
  const all = Object.entries(attrs && typeof attrs === 'object' && !Array.isArray(attrs) ? attrs : {})
    .map(([k, v]) => ({ k: String(k).trim(), v: valueOf(v) }))
    .filter((x) => x.k && x.v && x.v.length <= maxLen && !SKIP.test(norm(x.k)));
  // "Güç" (Hp) varken aynı bilginin kW karşılığı ayrıca öne çıkarılmaz (teknik tabloda durur).
  const list = all.some((x) => norm(x.k) === 'güç') ? all.filter((x) => norm(x.k) !== 'maksimum güç') : all;
  const rank = (x) => RANK.get(norm(x.k)) ?? PRIORITY.length;
  return list.map((x, i) => ({ ...x, i, r: rank(x) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, max).map(({ k, v }) => ({ k, v }));
}

/** En çok `max` özelliğin değerleri: "6 Hp, 4 zamanlı, Uzun (L)". */
export const specLine = (attrs, max = 3) => specBadges(attrs, max, 22).map((x) => x.v).join(', ');

// Kart notu: yalnız tek başına okununca anlaşılan özellikler. [özellik adı, birimsiz sayıya eklenecek söz, dolu değere eklenecek söz]
const NOTE = [
  [/^güç$/], [/^motor gücü$/], [/^motor tipi$/], [/^batarya$/], [/^(boy|uzunluk) \(cm\)$/, ' cm'], [/^boy$/, null, null, /\d (m|cm)$/],
  [/^ağırlık$/, null, null, /\d ?kg$/i], [/^ağırlık \(kg\)$/, ' kg'], [/^(maksimum )?kişi( sayısı)?$/, ' kişi'], [/^en yüksek hız$/], [/^derinlik sınırı$/, null, ' derinlik'],
  [/^kapasite$/, null, null, /\d ?(l|lt|litre)$/i], [/^hacim$/, null, null, /\d ?(l|lt|litre)$/i], [/^hacim \(l\)$/, ' L'], [/^ekran (ebadı|boyutu)$/, null, ' ekran'], [/^şaft boyu$/, null, ' şaft'],
];
const NUM = /^\d+([.,]\d+)?(\+\d+)?$/;
/** Ana sayfa kartının notu: 2-3 anlamlı özellik ("2,90 m, 39 kg, 4 kişi"); ölçü dizisi, açı, desibel, akım gibi değerler yazılmaz. İkiden azsa ''. */
export function cardNote(attrs, max = 3) {
  const all = Object.entries(attrs && typeof attrs === 'object' && !Array.isArray(attrs) ? attrs : {}).map(([k, v]) => [norm(k), valueOf(v)]);
  const out = [];
  for (const [re, unit, word, must] of NOTE) {
    let v = all.find(([k]) => re.test(k))?.[1];
    if (!v || out.length >= max) continue;
    if (/şaft/.test(re.source)) v = v.replace(/\s*\([^)]*\)/g, '').toLocaleLowerCase('tr-TR');
    if (/ekran/.test(re.source)) v = v.split('/')[0].trim();
    if (unit) v = NUM.test(v) ? v + unit : '';
    else if (NUM.test(v)) v = '';
    if (!v || v.length > 22 || (must && !must.test(v)) || /\d\s*[x×]\s*\d|\d-\d+-|°|\bdb\b|@|[;,] /i.test(v) || (/şaft/.test(re.source) && /\d/.test(v))) continue;
    out.push((word ? v + word : v).replace(/(\d) (?=\S)/g, '$1\u00a0'));
  }
  return out.length > 1 ? out.join(', ') : '';
}
