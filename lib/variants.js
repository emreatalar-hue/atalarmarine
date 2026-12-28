// Aynı ürünün çeşitleri (lib/catalog.js familyOf): hangi özellikler değişiyor, seçim düğmesi ve tablo satırları. Saf modül.
import { attrLabel } from './attr-label.js';
import { differs } from './compare-rules.js';

const SKIP = /^(marka|ürün kodu|barkod|gtin|mpn)$/i;
const val = (v) => [].concat(v ?? []).map((x) => String(x ?? '').trim()).filter(Boolean).join(', ');
const COLS_MAX = 5;

/** Türkçe sayı yazımına göre doğal sıralama: "900 kg" < "1.400 kg" (binlik nokta), "2,25 mm" < "2,5 mm" (ondalık virgül). */
export function naturalCompare(a, b) {
  const split = (s) => String(s ?? '').match(/\d+(?:\.\d{3})*(?:,\d+)?|\D+/g) || [];
  const num = (t) => (/^\d/.test(t) ? Number(t.replace(/\.(?=\d{3})/g, '').replace(',', '.')) : null);
  const [x, y] = [split(a), split(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === undefined || y[i] === undefined) return x.length - y.length;
    const [m, n] = [num(x[i]), num(y[i])];
    const d = m !== null && n !== null ? m - n : x[i].localeCompare(y[i], 'tr');
    if (d) return d;
  }
  return 0;
}

/**
 * → { keys: tablonun özellik sütunları, rows: [{ slug, code, price, quote, inStock, on, cells, label }], chips: düğmeye sığacak kadar kısa mı,
 *     title: düğme grubunun adı }. Önce seçimi belirleyen özellikler (her çeşitte dolu, en çok farklı değer) gelir; değişen özellik yoksa sütun boştur.
 */
export function variantOptions(family, id) {
  const none = { keys: [], rows: [], chips: false, title: '' };
  if (!family || family.length < 2) return none;
  const names = [];
  for (const p of family) for (const k of Object.keys(p.attrs || {})) if (!SKIP.test(k) && !names.includes(k)) names.push(k);
  const info = names.map((k, i) => {
    const values = family.map((p) => val(p.attrs?.[k]));
    return { k, i, values, full: values.filter(Boolean).length, uniq: new Set(values.filter(Boolean)).size, long: values.some((v) => v.length > 40) };
  }).filter((x) => !x.long && x.full >= 2 && differs(x.values));
  // Çeşidin adında geçen özellik ("… - Boy 0,80 mm, Renk Mavi") seçimi yapan özelliktir.
  const named = (x) => family.filter((p) => p.name.includes(`${x.k} `)).length >= family.length / 2;
  const cols = info.sort((a, b) => Number(named(b)) - Number(named(a)) || b.full - a.full || a.i - b.i).slice(0, COLS_MAX);
  // Düğme etiketi: çeşitleri birbirinden ayıran en az sayıda özellik.
  let pick = 0;
  for (let n = 1; n <= Math.min(3, cols.length); n++) {
    if (new Set(family.map((_, r) => cols.slice(0, n).map((c) => c.values[r]).join('|'))).size === family.length) {
      pick = n;
      break;
    }
  }
  // Birden çok özellikli etikette çıplak sayı adıyla yazılır ("Volt 12, Watt 1000"); tek özellikte ad başlıkta durur.
  const named1 = (k, v) => (pick > 1 && /^[\d.,/ x-]+$/i.test(v) ? `${attrLabel(k)} ${v}` : v);
  const rows = family.map((p, r) => ({
    slug: p.slug, code: p.codeShown || p.sku, price: p.price, quote: Boolean(p.quote), inStock: p.inStock, on: p.id === id, thumb: p.thumb || '', name: p.name, ...(p.yan ? { ad: p.name } : {}),
    cells: cols.map((c) => c.values[r]), label: p.yan ? p.name : cols.slice(0, pick).map((c) => named1(c.k, c.values[r])).filter(Boolean).join(', '),
  }));
  // Aksesuar ve parçalar ana ürün çeşitlerinden sonra gelir.
  rows.sort((a, b) => Number('ad' in a) - Number('ad' in b) || a.price - b.price || naturalCompare(a.cells.join(' '), b.cells.join(' ')));
  const chips = pick > 0 && rows.length <= 12 && rows.every((r) => r.label && r.label.length <= 28);
  if (chips) rows.sort((a, b) => naturalCompare(a.label, b.label));
  return { keys: cols.map((c) => c.k), rows, chips, title: cols.slice(0, pick || 1).map((c) => attrLabel(c.k)).join(', ') };
}

/**
 * Çeşit tablosunun görünümü. Görünen ilk `shown` satırın yarısından fazlasında boş olan özellik sütunu yazılmaz; çeşitlerin fotoğrafları
 * birbirinden farklıysa photos true olur. Bütün sütunlar gizlenecekse (her çeşidin ölçüsü başka adlı) değerler tek "Ölçüler" sütununda toplanır. → { keys, rows (cells sütunlara göre kırpılmış), photos }
 */
export function variantTable({ keys, rows }, shown = 10) {
  const top = rows.slice(0, shown);
  const main = top.filter((r) => !r.ad);
  const seen = main.length ? main : top;
  const keep = keys.map((_, i) => seen.filter((r) => !r.cells[i]).length * 2 <= seen.length);
  const merge = keys.length > 0 && !keep.includes(true);
  // Aksesuar ve parça satırı (ad) ölçüler yerine kendi adıyla yazılır; ölçü sütunu olmayan ailede ad için tek sütun açılır.
  // Ölçüler çeşitleri ayırmıyor ama adları ayırıyorsa (rozetin anlamı, lambanın rengi) satırlarda ad yazılır.
  const kisa = (r) => r.ad || String(r.name || r.code).replace(/ \([0-9A-Z]+\)$/, '');
  const say = (f) => new Set((rows.filter((r) => !r.ad).length ? rows.filter((r) => !r.ad) : rows).map(f)).size;
  const adla = say(kisa) > say((r) => r.cells.filter((_, i) => merge || keep[i]).join('|'));
  if (adla || (!keys.length && rows.some((r) => r.ad))) return { keys: ['Ürün'], rows: rows.map((r) => ({ ...r, cells: [kisa(r)] })), photos: new Set(rows.map((r) => r.thumb).filter(Boolean)).size > 1 };
  const joined = (r) => [r.cells.map((c, i) => c && `${attrLabel(keys[i])}: ${c}`).filter(Boolean).join(', ')];
  return {
    keys: merge ? ['Ölçüler'] : keys.filter((_, i) => keep[i]),
    rows: rows.map((r) => (r.ad || r.cells.some((c, i) => c && (merge || keep[i])) ? r : { ...r, ad: kisa(r) })).map((r) => ({ ...r, cells: merge ? joined(r) : r.cells.filter((_, i) => keep[i]) })),
    photos: new Set(rows.map((r) => r.thumb).filter(Boolean)).size > 1,
  };
}
