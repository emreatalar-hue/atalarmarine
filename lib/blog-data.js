// Blog için canlı ürün bilgisi (fiyat, stok, fotoğraf) ve yazı görseli.
import { many } from './db.js';
import { COLS, row } from './catalog.js';
import { catThumb } from './kategori-gorsel.js';
import { categoryPhoto } from './category-content.js';
import { postSkus } from './blog.js';

/** posts içinde geçen ürünler: Map(sku → satır). Yayında olmayan ürün gelmez. */
export async function postProducts(posts) {
  const skus = [...new Set(posts.flatMap(postSkus))];
  if (!skus.length) return new Map();
  const rows = await many(`SELECT ${COLS} FROM products WHERE sku = ANY($1) AND NOT pending AND (price > 0 OR quote_only)`, [skus]).catch(() => []);
  return new Map(rows.map((r) => [r.sku, row(r)]));
}

/** Yazı görseli: { src, photo } — ürün fotoğrafı ya da kategori görseli. */
export function postImage(post, products) {
  const p = post.gorsel?.tip === 'urun' ? products.get(post.gorsel.sku) : null;
  if (p?.thumb) return { src: p.thumb, product: true };
  const slug = post.gorsel?.tip === 'kategori' ? post.gorsel.slug : post.kategori;
  const photo = categoryPhoto(slug);
  if (photo?.src) return { src: photo.src, product: false };
  const t = catThumb(slug);
  return t ? { src: typeof t === 'string' ? t : t.src, product: false } : null;
}

/**
 * Yazıdaki /urun/... bağlantılarını denetler: Map(yazılan adres → güncel adres ya da null). Adres değişmişse sondaki ürün koduyla
 * bulunur; ürün artık yoksa bağlantı düz metne döner (yazıda kırık bağlantı kalmaz).
 */
export async function productLinks(post) {
  const slugs = [...new Set([...JSON.stringify(post).matchAll(/\]\(\/urun\/([a-z0-9-]+)\)/g)].map((m) => m[1]))];
  if (!slugs.length) return new Map();
  const live = new Set((await many('SELECT slug FROM products WHERE slug = ANY($1) AND NOT pending', [slugs]).catch(() => slugs.map((slug) => ({ slug })))).map((r) => r.slug));
  const out = new Map();
  for (const s of slugs) {
    if (live.has(s)) continue;
    const code = s.match(/-([a-z0-9]{5,})$/)?.[1];
    const hit = code ? await many('SELECT slug FROM products WHERE slug LIKE $1 AND NOT pending LIMIT 2', [`%-${code}`]).catch(() => []) : [];
    out.set(`/urun/${s}`, hit.length === 1 ? `/urun/${hit[0].slug}` : null);
  }
  return out;
}
