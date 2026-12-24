// Blog yazıları: data/blog/<slug>.json. "tarih" gelecekteyse yazı görünmez, zamanı gelince kendiliğinden yayına girer (yeniden dağıtım gerekmez).
// Her gün 3 yazı, 3 farklı kategoriden (Emre'nin kararı, 2026-12-24). Biçim: tasarim/BLOG-BICIMI.md.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(process.cwd(), 'data/blog');
export const BLOG_PAGE = 12;
let cache = null;

/** Bozuk dosya siteyi düşürmez: atlanır ve günlüğe yazılır. */
function load(dir = DIR) {
  let files = [];
  try {
    files = readdirSync(dir).filter((f) => /^[a-z0-9-]+\.json$/.test(f));
  } catch {
    return [];
  }
  return files.flatMap((f) => {
    try {
      const p = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      if (`${p.slug}.json` !== f || !p.baslik || !p.aciklama || !Array.isArray(p.govde) || !Number.isFinite(Date.parse(p.tarih))) throw new Error('alan eksik');
      return [p];
    } catch (err) {
      console.error(`[blog] ${f}: ${err.message}`);
      return [];
    }
  }).sort((a, b) => Date.parse(b.tarih) - Date.parse(a.tarih) || a.slug.localeCompare(b.slug));
}
export const allPosts = () => (cache && process.env.NODE_ENV === 'production' ? cache : (cache = load()));
export const livePosts = (now = Date.now()) => allPosts().filter((p) => Date.parse(p.tarih) <= now);
export const postBySlug = (slug, now) => livePosts(now).find((p) => p.slug === slug) || null;

/** Aynı kategoriden, yoksa en yeni yazılar. */
export const relatedPosts = (post, n = 3, now) => {
  const rest = livePosts(now).filter((p) => p.slug !== post.slug);
  return [...rest.filter((p) => p.kategori === post.kategori), ...rest.filter((p) => p.kategori !== post.kategori)].slice(0, n);
};

const HOSTS = /^https:\/\/([a-z0-9-]+\.)*[a-z0-9-]+\.[a-z]{2,}(\/[^\s"<>]*)?$/i;
/** Metindeki [ad](adres) bağlantıları → [{ x, href? }]. Yalnız site içi yol ya da https adresi bağlantı olur; başka her şey düz metindir. */
export function inline(text) {
  const out = [];
  let at = 0;
  for (const m of String(text ?? '').matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > at) out.push({ x: text.slice(at, m.index) });
    const ok = /^\/(?!\/)[^\s"<>]*$/.test(m[2]) || HOSTS.test(m[2]);
    out.push(ok ? { x: m[1], href: m[2] } : { x: m[1] });
    at = m.index + m[0].length;
  }
  if (at < String(text ?? '').length) out.push({ x: String(text).slice(at) });
  return out;
}
export const plain = (text) => inline(text).map((p) => p.x).join('');
export const anchor = (text) => plain(text).toLocaleLowerCase('tr-TR').replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
/** Okuma süresi (dakika): dakikada 200 sözcük. */
export const readMinutes = (p) => {
  const words = p.govde.flatMap((b) => (Array.isArray(b.x) ? b.x : b.satirlar ? b.satirlar.flat() : [b.x || ''])).map(plain).join(' ').split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
};
export const postSkus = (p) => [...new Set([...(p.gorsel?.tip === 'urun' ? [p.gorsel.sku] : []), ...p.govde.filter((b) => b.t === 'urunler').flatMap((b) => b.sku || [])])];
export const blogDate = (iso) => new Date(iso).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', year: 'numeric' });
