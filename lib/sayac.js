import { many, query } from './db.js';

/** Sıralama için bakılan gün sayısı ve sıralamanın anlamlı sayılması için gereken en az toplam görüntülenme. */
export const VIEW_DAYS = 30;
export const VIEW_MIN = 100;
const KEEP_DAYS = 400;
export const SLUG_RE = /^[a-z0-9-]{1,160}$/;

/** Ürün sayfası görüntülenmesini günlük toplama ekler. Yalnız sayı tutulur; ziyaretçiye ait hiçbir bilgi yazılmaz. */
export async function countView(slug) {
  if (!SLUG_RE.test(String(slug || ''))) return false;
  const r = await query(
    `INSERT INTO product_views (product_id, day, views)
     SELECT id, (now() AT TIME ZONE 'Europe/Istanbul')::date, 1 FROM products WHERE slug = $1 AND NOT pending
     ON CONFLICT (day, product_id) DO UPDATE SET views = product_views.views + 1`,
    [slug]
  );
  return r.rowCount === 1;
}

/** Son VIEW_DAYS günün en çok bakılan, stokta ve fiyatlı ürünleri; aynı ürünün çeşitleri (family) tek satırdır, en çok bakılan çeşit gösterilir. */
export async function topViewed(limit = 30) {
  const [items, total] = await Promise.all([
    many(
      `WITH v AS (SELECT product_id, sum(views)::int AS n FROM product_views
                   WHERE day > (now() AT TIME ZONE 'Europe/Istanbul')::date - $1::int GROUP BY product_id),
            f AS (SELECT p.sku, p.slug, p.name, p.brand, p.group_slug, p.subgroup, p.price,
                         sum(v.n) OVER (PARTITION BY p.family) AS total,
                         row_number() OVER (PARTITION BY p.family ORDER BY v.n DESC, p.price, p.sku) AS r
                    FROM v JOIN products p ON p.id = v.product_id
                   WHERE p.in_stock AND NOT p.pending AND p.price > 0 AND NOT p.quote_only)
       SELECT sku, slug, name, brand, group_slug, subgroup FROM f WHERE r = 1 ORDER BY total DESC, sku LIMIT $2`,
      [VIEW_DAYS, limit]
    ),
    many(`SELECT coalesce(sum(views), 0)::int AS n FROM product_views WHERE day > (now() AT TIME ZONE 'Europe/Istanbul')::date - $1::int`, [VIEW_DAYS]),
  ]);
  return { enough: (total[0]?.n || 0) >= VIEW_MIN, items };
}

/** Eski günler silinir (eşitleme işçisi). */
export const purgeViews = () => query(`DELETE FROM product_views WHERE day < (now() AT TIME ZONE 'Europe/Istanbul')::date - $1::int`, [KEEP_DAYS]);
