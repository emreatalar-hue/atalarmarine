// Sepetteki adet sınırı (tarayıcıda ve sunucuda kullanılır). Emre'nin kararı, 2026-12-31: metreyle satılan ürünlerde (halat, zincir,
// kablo, hortum) sınır 200; diğer ürünlerde 10. Ürünün sınırı products.meta.maxQty'dedir (lib/sync/deka.js: 200 ile tedarikçi stokunun
// küçüğü); alan yoksa 10. Metreyle satılan ürün, özelliğinde "Satış birimi: 1 metre" yazandır.
export const PIECE_MAX = 10;
export const BULK_MAX = 200;
export const maxQtyOf = (meta) => {
  const n = Math.floor(Number(meta?.maxQty));
  return n >= 1 ? Math.min(BULK_MAX, n) : PIECE_MAX;
};
export const isMetre = (attrs) => String([].concat(attrs?.['Satış birimi'] ?? '')[0] ?? '').trim() === '1 metre';
/** Kutuda yazan adet → 1 ile sınır arasında tam sayı. */
export const clampQty = (v, max = PIECE_MAX) => Math.max(1, Math.min(max, Math.floor(Number(v)) || 1));
/** SQL: sipariş satırının ürünü (p) metreyle mi satılıyor (sipariş sayfası ve e-postalarda "metre" yazılır). */
export const METRE_SQL = "(coalesce(p.attrs->'Satış birimi'->>0, '') = '1 metre') AS metre";
