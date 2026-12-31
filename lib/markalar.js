// Bütün markalar (/markalar): sitede ürünü listelenen her marka bir kez. Logosu olanlar önce, alfabetik; logosu bulunamayanlar yazıyla sonda.
import { many } from './db.js';
import { logoKey } from './rows.js';
import { brandLogos } from './brand-logos.js';
import { memoize } from './memo.js';

// Aynı markanın iki yazımı (iki tedarikçi) tek marka sayılır.
const SAME = { 'marine-town': 'marinetown', 'fireboy-xintex': 'fireboy', 'quick---sigmar': 'sigmar-marine' };

const tr = new Intl.Collator('tr', { sensitivity: 'base', numeric: true });

/** Saf: [{ name }] → { withLogo: [{ key, name }], textOnly: [{ key, name }] }. Aynı anahtarlı yazımlar tek marka sayılır. */
export function splitBrands(rows, logos = brandLogos()) {
  const have = new Set(logos);
  const by = new Map();
  const all0 = rows.map((r) => String(r.name || '').trim()).map((name) => ({ name, key: logoKey(name) }));
  const keys = new Set(all0.map((b) => b.key));
  for (const { name, key } of all0) {
    if (SAME[key] && keys.has(SAME[key])) continue;
    if (key && !by.has(key)) by.set(key, { key, name });
  }
  const all = [...by.values()].sort((a, b) => tr.compare(a.name, b.name));
  return { withLogo: all.filter((b) => have.has(b.key)), textOnly: all.filter((b) => !have.has(b.key)) };
}

export const allBrands = memoize(async () => splitBrands(await many(
  `SELECT min(btrim(brand)) AS name FROM products
    WHERE NOT pending AND (price > 0 OR quote_only) AND coalesce(btrim(brand), '') <> '' GROUP BY lower(btrim(brand)) ORDER BY 1 LIMIT 1000`
)), { ttlMs: 5 * 60_000, max: 1 });
