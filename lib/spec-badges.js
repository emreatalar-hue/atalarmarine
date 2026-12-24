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

/** Kart altındaki tek satır not: "6 Hp, 4 zamanlı, Uzun (L)". */
export const specLine = (attrs, max = 3) => specBadges(attrs, max, 22).map((x) => x.v).join(', ');
