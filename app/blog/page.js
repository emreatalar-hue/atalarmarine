import './blog.css';
import { notFound } from 'next/navigation';
import BlogCard from '@/components/BlogCard.js';
import { BLOG_PAGE, livePosts } from '@/lib/blog.js';
import { postImage, postProducts } from '@/lib/blog-data.js';
import { menuGroups } from '@/lib/catalog.js';
import { pageOg } from '@/lib/seo.js';
import PageCrumbs from '@/components/PageCrumbs.js';

export const dynamic = 'force-dynamic';

const read = async (searchParams) => {
  const q = await searchParams;
  const kategori = typeof q.kategori === 'string' && /^[a-z0-9-]{2,60}$/.test(q.kategori) ? q.kategori : '';
  const page = /^\d{1,4}$/.test(String(q.sayfa || '')) ? Math.max(1, Number(q.sayfa)) : 1;
  return { kategori, page };
};

export async function generateMetadata({ searchParams }) {
  const { kategori, page } = await read(searchParams);
  return {
    title: page > 1 ? `Blog, sayfa ${page}` : 'Blog: Tekne, Motor ve Deniz Rehberi',
    description: `Motor seçimi, şişme bot bakımı, akü hesabı, demirleme ve deniz güvenliği üzerine pratik yazılar. Her gün yeni rehberler${page > 1 ? ` (sayfa ${page})` : ''}.`,
    alternates: { canonical: page > 1 ? `/blog?sayfa=${page}` : '/blog' },
    openGraph: pageOg(page > 1 ? `/blog?sayfa=${page}` : '/blog'),
    ...(kategori ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BlogPage({ searchParams }) {
  const { kategori, page } = await read(searchParams);
  const posts = livePosts();
  const names = Object.fromEntries((await menuGroups().catch(() => [])).map((c) => [c.slug, c.name]));
  const cats = [...new Set(posts.map((p) => p.kategori))].filter((c) => names[c]).sort((a, b) => names[a].localeCompare(names[b], 'tr'));
  const list = kategori ? posts.filter((p) => p.kategori === kategori) : posts;
  const pages = Math.max(1, Math.ceil(list.length / BLOG_PAGE));
  if (page > pages || (kategori && !list.length)) notFound();
  const shown = list.slice((page - 1) * BLOG_PAGE, page * BLOG_PAGE);
  const products = await postProducts(shown);
  const href = (n) => `/blog${kategori || n > 1 ? '?' : ''}${[kategori && `kategori=${kategori}`, n > 1 && `sayfa=${n}`].filter(Boolean).join('&')}`;
  return (
    <div className="bl">
      <header className="bl-head"><div className="pk-wrap">
        <PageCrumbs name="Blog" path="/blog" />
        <h1>Blog</h1>
        <p>Motor seçiminden akü hesabına, bottan demirlemeye: denizde işe yarayan kısa rehberler. Her gün yeni yazılar ekleniyor.</p>
        {cats.length > 1 && (
          <nav aria-label="Blog kategorileri"><ul className="bl-chips">
            <li><a href="/blog" className={!kategori ? 'is-on' : ''} aria-current={!kategori ? 'page' : undefined}>Tümü</a></li>
            {cats.map((c) => <li key={c}><a href={`/blog?kategori=${c}`} className={kategori === c ? 'is-on' : ''} aria-current={kategori === c ? 'page' : undefined}>{names[c]}</a></li>)}
          </ul></nav>
        )}
      </div></header>
      <div className="pk-wrap">
        {shown.length ? <ul className="bl-list">{shown.map((p) => <BlogCard key={p.slug} post={p} img={postImage(p, products)} category={names[p.kategori]} />)}</ul> : <p>Yazılar hazırlanıyor.</p>}
        {pages > 1 && (
          <nav className="pk-pager" aria-label="Sayfalar">
            {page > 1 && <a href={href(page - 1)} rel="prev">Önceki</a>}
            {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2).map((n) => <a key={n} href={href(n)} className={n === page ? 'is-on' : ''} aria-current={n === page ? 'page' : undefined} aria-label={`Sayfa ${n}`}>{n}</a>)}
            {page < pages && <a href={href(page + 1)} rel="next">Sonraki</a>}
          </nav>
        )}
      </div>
    </div>
  );
}
