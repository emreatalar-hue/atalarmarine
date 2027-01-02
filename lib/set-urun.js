// Hazır setlerin güncel ürünleri (fiyat, stok, fotoğraf).
import { many } from './db.js';
import { memoize } from './memo.js';
import { SETLER, setKur } from './setler.js';
import { birimOf, maxQtyOf } from './unit.js';
import { unitShippingFee } from './shipping.js';
import { zincirKg } from './zincir.js';

/** Satılabilen setler, parçaları stoktaki ürünlere bağlı. */
export const setler = memoize(async () => {
  const skus = SETLER.flatMap((s) => s.parcalar.flatMap((p) => p.adaylar));
  const rows = await many('SELECT sku, slug, name, thumb, price::float8 AS price, attrs, meta, admin_qty FROM products WHERE sku = ANY($1) AND in_stock AND NOT pending AND NOT quote_only AND price > 0', [skus]);
  const m = new Map(rows.map((r) => [r.sku, { sku: r.sku, slug: r.slug, name: r.name, thumb: r.thumb, price: r.price, birim: birimOf(r.attrs), max: maxQtyOf(r.meta, r.admin_qty), kg: zincirKg(r), kargo: unitShippingFee(r.price) }]));
  return SETLER.map((s) => setKur(s, m)).filter(Boolean);
}, { ttlMs: 60_000 });
