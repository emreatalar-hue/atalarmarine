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
