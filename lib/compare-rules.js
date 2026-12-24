// Ürün karşılaştırma: liste kuralları ve tablo satırları. Hem tarayıcıda hem sunucuda kullanılır (veritabanına bağlanmaz).

import { attrLabel } from './attr-label.js';

export const COMPARE_MAX = 4;
/** Kaynakta yazmayan değer. */
export const NO_VALUE = 'Belirtilmemiş';
export const SLUG_RE = /^[a-z0-9-]{1,160}$/;

/** Ürün adresi listesini temizler: geçersizler ve tekrarlar atılır, en fazla COMPARE_MAX ürün kalır. */
export function cleanSlugs(list) {
  const out = [];
  for (const s of Array.isArray(list) ? list : []) {
    if (typeof s === 'string' && SLUG_RE.test(s) && !out.includes(s)) out.push(s);
    if (out.length >= COMPARE_MAX) break;
  }
  return out;
}

/** "?s=a,b,c" değerini okur. Geçersiz ürün adresi varsa null döner (istek reddedilir). */
export function parseSlugParam(value) {
  const parts = String(value || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!parts.length || parts.length > COMPARE_MAX || parts.some((s) => !SLUG_RE.test(s))) return null;
  return [...new Set(parts)];
}

/** Listeye ekler ya da listeden çıkarır. Liste doluysa eklenmez: { list, full: true }. */
export function toggleSlug(list, slug) {
  const cur = cleanSlugs(list);
  if (cur.includes(slug)) return { list: cur.filter((s) => s !== slug), full: false };
  if (cur.length >= COMPARE_MAX) return { list: cur, full: true };
  return { list: SLUG_RE.test(slug) ? [...cur, slug] : cur, full: false };
}

const text = (v) => (v == null ? '' : [].concat(v).map((x) => String(x ?? '').trim()).filter(Boolean).join(', '));
const norm = (s) => s.toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();

/**
 * Özellik satırları: ürünlerin tüm özellik adlarının birleşimi (ilk görülme sırasıyla). Değeri olmayan hücre NO_VALUE ("Belirtilmemiş") olur.
 * "Marka" özelliği atlanır: tablonun kendi Marka satırı vardır (iki kez görünmesin).
 * differs: en az iki ürün varken değerler (büyük-küçük harf ve boşluk farkı gözetmeksizin) birbirinden farklıysa true.
 */
export function attrRows(products) {
  const keys = [];
  for (const p of products) for (const k of Object.keys(p.attrs || {})) if (!keys.includes(k) && norm(k) !== 'marka') keys.push(k);
  return keys.map((k) => {
    const values = products.map((p) => text(p.attrs?.[k]) || NO_VALUE);
    return { key: attrLabel(k), values, differs: differs(values) };
  });
}

export function differs(values) {
  return values.length > 1 && new Set(values.map((v) => norm(String(v)))).size > 1;
}

// Karşılaştırılabilir ürün türü: Türkçe adda tür en sondaki addır ("Otomatik şişme can yeleği için tekrar kullanım kiti" bir kittir, can yeleği değil).
const FOLD = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };
const fold = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/[ışğüöçâîû]/g, (c) => FOLD[c]);
// Tür bildirmeyen son sözcükler: renk, ölçü, seçenek ve sınıf ekleri.
const TAIL = /^(siyah|beyaz|gri|acik|koyu|lacivert|mavi|mavisi|kirmizi|sari|yesil|turuncu|turkuaz|uzay|pembe|kahve|krom|bej|model|modeli|tip|tipi|seri|serisi|set|adet|cift|tek|yeni|galvanizli|paslanmaz|celik|celigi|plastik|aluminyum|inox|aisi|en|iso|imo|msc|uzun|kisa|saft|kw|hp|watt|volt|amper|ah|wh|w|v|a|n|m|cm|mm|lt|kg|l|x|s|xl|ve|ile|h|dahil|haric|gonderici)$/;
const GENERIC = /^(kit|kiti|seti|takimi|parca|parcasi|aksesuar|aksesuari|adaptor|adaptoru|sistem|sistemi|malzemesi|yedekleri|elemani|baglantisi)$/;
const PET = /evcil|kopek|kedi/;
/** Ürün türünün kökü ("motoru" → "moto", "yeleği" → "yele") ya da ''. */
export function kindOf(name, brand = '') {
  let s = fold(name).split(/\s-\s|\s*[(,;]/)[0];
  const parts = s.split(/\sicin\s/);
  if (parts.length > 1 && parts.at(-1).trim()) s = parts.at(-1);
  // Cümle gibi yazılmış adlar ("Can yeleği. EN ISO 12402-3. 150N."): tür ilk parçadadır; ilk parça tek sözcükse sıradakine bakılmaz.
  s = s.split(/\.\s/)[0];
  const skip = new Set(fold(brand).split(/[^a-z0-9]+/));
  const w = s.split(/[^a-z0-9]+/).filter((x) => x && !skip.has(x));
  while (w.length && (TAIL.test(w.at(-1)) || /\d/.test(w.at(-1)))) w.pop();
  const last = w.at(-1) || '';
  if (last.length < 3) return '';
  // Tek başına tür bildirmeyen adlar ("… kiti", "… seti") önceki sözcükle birlikte tür sayılır: çevrim kiti, tamir kiti.
  return (GENERIC.test(last) ? w.slice(-2) : [last]).map((x) => x.slice(0, 4)).join(' ');
}
const kw = (attrs) => {
  const t = [].concat(attrs?.['Güç'] ?? '')[0] || '';
  const n = Number((/([\d.,]+)/.exec(t)?.[1] || 'x').replace(/\.(?=\d{3})/g, '').replace(',', '.'));
  return /hp|bg/i.test(t) ? n * 0.7355 : n;
};
/** İki üründe de yazan teknik özellik sayısı (marka, model, renk sayılmaz). */
export const sharedAttrs = (a, b) => Object.keys(a.attrs || {}).filter((k) => !/^(marka|model|model kodu|ürün kodu|renk|garanti)$/i.test(k) && text(b.attrs?.[k])).length;
const BAND = 4; // en çok 4 kat fiyat farkı
/**
 * "Benzerleriyle karşılaştırın" adayı: aynı alt kategori, aynı tür, yakın fiyat (fiyatsız teklif ürününde fiyata bakılmaz) ve en çok 4 kat güç
 * farkı. Uygun değilse null; uygunsa puan (ortak özellik sayısı, güç ve fiyat yakınlığı, addaki ortak sözcükler). a: sayfadaki ürün.
 * Satırlar: { name, brand, subgroup, price, attrs }.
 */
export function compareScore(a, b) {
  if (!a.subgroup || a.subgroup !== b.subgroup) return null;
  const kind = kindOf(a.name, a.brand);
  if (!kind || kind !== kindOf(b.name, b.brand) || PET.test(fold(a.name)) !== PET.test(fold(b.name))) return null;
  const [p, q] = [Number(a.price), Number(b.price)];
  const gap = p > 0 && q > 0 ? Math.abs(Math.log(q / p)) : 0.6; // fiyatsız adayda orta uzaklık
  if (gap > Math.log(BAND)) return null;
  const power = Math.abs(Math.log(kw(b.attrs) / kw(a.attrs)));
  if (power > Math.log(BAND)) return null;
  const shared = sharedAttrs(a, b);
  const words = (r) => new Set(fold(r.name).split(' - ')[0].split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const [x, y] = [words(a), words(b)];
  const alike = [...x].filter((w) => y.has(w)).length / Math.max(1, new Set([...x, ...y]).size);
  return Math.min(shared, 6) * 0.5 + alike * 1.5 - gap * 1.5 - (Number.isFinite(power) ? power * 2 : 0);
}
