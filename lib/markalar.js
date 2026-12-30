// Bütün markalar (/markalar): sitede ürünü listelenen her marka bir kez. Logosu olanlar önce, alfabetik; logosu bulunamayanlar yazıyla sonda.
import { many } from './db.js';
import { logoKey } from './rows.js';
import { brandLogos } from './brand-logos.js';
import { memoize } from './memo.js';

const tr = new Intl.Collator('tr', { sensitivity: 'base', numeric: true });

/** Saf: [{ name }] → { withLogo: [{ key, name }], textOnly: [{ key, name }] }. Aynı anahtarlı yazımlar tek marka sayılır. */
export function splitBrands(rows, logos = brandLogos()) {
  const have = new Set(logos);
  const by = new Map();
  for (const r of rows) {
    const name = String(r.name || '').trim();
    const key = logoKey(name);
    if (key && !by.has(key)) by.set(key, { key, name });
  }
  const all = [...by.values()].sort((a, b) => tr.compare(a.name, b.name));
  return { withLogo: all.filter((b) => have.has(b.key)), textOnly: all.filter((b) => !have.has(b.key)) };
}

export const allBrands = memoize(async () => splitBrands(await many(
  `SELECT min(btrim(brand)) AS name FROM products
    WHERE NOT pending AND (price > 0 OR quote_only) AND coalesce(btrim(brand), '') <> '' GROUP BY lower(btrim(brand)) ORDER BY 1 LIMIT 1000`
)), { ttlMs: 5 * 60_000, max: 1 });
