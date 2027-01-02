// Sepetteki adet sınırı ve satış birimi (tarayıcıda ve sunucuda kullanılır). Emre'nin kararı, 2026-12-31: metreyle satılan ürünlerde
// (halat, zincir, kablo, hortum) sınır 200; diğer ürünlerde 10. Ürünün sınırı products.meta.maxQty'dedir (lib/sync/deka.js: 200 ile
// tedarikçi stokunun küçüğü; lib/sync/marintek-apply.js: 200); alan yoksa 10. Satış birimi ürünün "Satış birimi" özelliğindedir:
// "1 metre" ya da "1 kg" (galvaniz zincir); özellik yoksa ürün adetle satılır.
export const PIECE_MAX = 10;
export const BULK_MAX = 200;
export const maxQtyOf = (meta, adet = null) => {
  const n = Math.floor(Number(meta?.maxQty));
  const max = n >= 1 ? Math.min(BULK_MAX, n) : PIECE_MAX;
  return adet > 0 ? Math.min(max, adet) : max; // adet: panelden girilen stok adedi (products.admin_qty)
};
/** Satış birimi: 'metre', 'kg' ya da '' (adet). */
export const birimOf = (attrs) => /^1 (metre|kg)$/.exec(String([].concat(attrs?.['Satış birimi'] ?? '')[0] ?? '').trim())?.[1] || '';
/** Fiyatın yanında yazan birim notu: "1 metre fiyatı" / "1 kg fiyatı" (adetle satılan üründe boş). */
export const birimLabel = (birim) => (birim ? `1 ${birim} fiyatı` : '');
/** "45 metre", "30 kg", "2 adet". */
export const qtyText = (qty, birim) => `${qty} ${birim || 'adet'}`;
/** Kutuda yazan adet → 1 ile sınır arasında tam sayı. */
export const clampQty = (v, max = PIECE_MAX) => Math.max(1, Math.min(max, Math.floor(Number(v)) || 1));
/** SQL: sipariş satırının ürününün (p) satış birimi (sipariş sayfası ve e-postalarda "metre" / "kg" yazılır). */
export const BIRIM_SQL = "CASE p.attrs->'Satış birimi'->>0 WHEN '1 metre' THEN 'metre' WHEN '1 kg' THEN 'kg' ELSE '' END AS birim";
