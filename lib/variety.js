// Ürün listelerinde çeşitlilik: aynı modelin renk / boy çeşitleri yan yana gelmesin. Saf modül.
import { brandKey } from './rows.js';

// Aile: adın ilk iki sözcüğü (marka + model, ör. "sublue vapor").
const family = (p) => brandKey(p.name).split(' ').slice(0, 2).join(' ');

/** Adaylardan en çok n ürün: önce farklı aileler, yetmezse kalanlar (sıra korunur). used: atlanacak ürün kimlikleri. */
export function choose(pool, n, used = new Set(), skip = '') {
  const free = pool.filter((p) => !used.has(p.id));
  const seen = new Set(skip ? [family({ name: skip })] : []);
  const first = free.filter((p) => !seen.has(family(p)) && seen.add(family(p)));
  const ids = new Set(first.map((p) => p.id));
  return [...first, ...free.filter((p) => !ids.has(p.id))].slice(0, n);
}
