import { aracYazi } from '@/lib/araclar.js';
import '../blog.css';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import BlogCard from '@/components/BlogCard.js';
import ProductTile from '@/components/ProductTile.js';
import SafeImg from '@/components/SafeImg.js';
import { StackTable } from '@/components/CategoryView.js';
import { anchor, blogDate, inline, plain, postBySlug, readMinutes, relatedPosts } from '@/lib/blog.js';
import { postImage, postProducts, productLinks } from '@/lib/blog-data.js';
import { categoryMeta } from '@/lib/catalog.js';
import { faqLd } from '@/lib/category-content.js';
import { postTitle } from '@/lib/seo.js';
import { SITE_NAME } from '@/lib/brand.js';
import { nbspTL } from '@/lib/ui-money.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const post = postBySlug((await params).slug);
  if (!post) return { title: 'Yazı bulunamadı', robots: { index: false } };
  // Paylaşım görseli: yazının kendi görseli; okunamazsa sitenin genel görseli.
  const img = postImage(post, await postProducts([post]).catch(() => new Map()));
  const images = [img?.src || '/opengraph-image.png'];
  return {
    title: postTitle(post), // uzunsa site eki atılır (lib/seo.js)
    description: post.aciklama,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: 'article', title: post.baslik, description: post.aciklama, publishedTime: post.tarih, modifiedTime: post.guncelleme || post.tarih, url: `/blog/${post.slug}`, siteName: SITE_NAME, locale: 'tr_TR', images },
    twitter: { card: 'summary_large_image', images },
  };
}

// links: lib/blog-data.js productLinks (değişmiş ya da kalkmış ürün adresleri).
const Rich = ({ x, links }) => inline(nbspTL(x)).map((p0) => (p0.href && links?.has(p0.href) ? { x: p0.x, href: links.get(p0.href) } : p0)).map((p, i) => (p.href ? <a key={i} href={p.href} {...(p.href.startsWith('/') ? {} : { target: '_blank', rel: 'noopener' })}>{p.x}</a> : p.x));

function Block({ b, products, links }) {
  if (b.t === 'h2') return <h2 id={anchor(b.x)}>{plain(b.x)}</h2>;
  if (b.t === 'h3') return <h3>{plain(b.x)}</h3>;
  if (b.t === 'ul') return <ul>{b.x.map((t, i) => <li key={i}><Rich x={t} links={links} /></li>)}</ul>;
  if (b.t === 'ol') return <ol>{b.x.map((t, i) => <li key={i}><Rich x={t} links={links} /></li>)}</ol>;
  if (b.t === 'tablo') return <div className="bl-table">{b.baslik && <p className="bl-cap">{plain(b.baslik)}</p>}<StackTable head={b.sutunlar.map(plain)} rows={b.satirlar.map((r) => r.map((c, i) => <Rich key={i} x={String(c)} links={links} />))} caption={plain(b.baslik || '')} /></div>;
  if (b.t === 'urunler') {
    const list = (b.sku || []).map((s) => products.get(s)).filter((p) => p?.inStock);
    return list.length ? <ul className="am-tiles is-four bl-prods">{list.slice(0, 4).map((p) => <ProductTile key={p.id} p={p} />)}</ul> : null;
  }
  return <p><Rich x={b.x} links={links} /></p>;
}

export default async function BlogPost({ params }) {
  const post = postBySlug((await params).slug);
  if (!post) notFound();
  const arac = aracYazi(post.slug);
  const related = relatedPosts(post);
  const [products, category, links] = await Promise.all([postProducts([post, ...related]), categoryMeta(post.kategori).catch(() => null), productLinks(post)]);
  const names = Object.fromEntries(await Promise.all(related.map(async (p) => [p.kategori, (await categoryMeta(p.kategori).catch(() => null))?.name])));
  const img = postImage(post, products);
  const toc = post.govde.filter((b) => b.t === 'h2');
  const nonce = (await headers()).get('x-nonce') || undefined;
  const base = (process.env.APP_URL || 'https://atalarmarine.com').replace(/\/+$/, '');
  const org = { '@type': 'OnlineStore', '@id': `${base}/#magaza`, name: SITE_NAME, url: `${base}/`, logo: `${base}/icon-512.png` };
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.baslik, description: post.aciklama, datePublished: post.tarih, dateModified: post.guncelleme || post.tarih, inLanguage: 'tr', mainEntityOfPage: `${base}/blog/${post.slug}`, author: org, publisher: org, ...(img ? { image: new URL(img.src, `${base}/`).href } : {}) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Ana sayfa', '/'], ['Blog', '/blog'], [post.baslik, `/blog/${post.slug}`]].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}${u}` })) },
    ...(post.sss?.length ? [faqLd(post.sss)] : []),
  ].filter(Boolean);
  return (
    <article className="bl">
      <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <header className="bl-head"><div className="pk-wrap bl-head-in">
        <div>
          <nav className="pk-crumbs" aria-label="Konum"><a href="/">Ana sayfa</a> / <a href="/blog">Blog</a>{category && <> / <a href={`/kategori/${category.slug}`}>{category.name}</a></>}</nav>
          <h1>{post.baslik}</h1>
          <p>{post.ozet}</p>
          <p className="bl-meta"><time dateTime={post.tarih}>{blogDate(post.tarih)}</time>{post.guncelleme && blogDate(post.guncelleme) !== blogDate(post.tarih) && <> · Güncelleme: <time dateTime={post.guncelleme}>{blogDate(post.guncelleme)}</time></>} · {readMinutes(post)}&nbsp;dakika okuma</p>
        </div>
        {img && <div className={`bl-hero ${img.product ? 'is-product' : ''}`}>{img.product ? <SafeImg src={img.src} alt="" width="720" height="480" widths={[400, 800]} sizes="(max-width: 760px) 92vw, 460px" /> : <img src={img.src} alt="" width="720" height="480" />}</div>}
      </div></header>
      <div className={`pk-wrap bl-body${post.kisaCevap ? ' has-kisa' : ''}`}>
        {/* Yazının sorusuna doğrudan cevap (tasarim/BLOG-BICIMI.md). */}
        {post.kisaCevap && <section className="bl-kisa" aria-labelledby="bl-kisa"><h2 id="bl-kisa">Kısa cevap</h2><p>{nbspTL(post.kisaCevap)}</p></section>}
        {toc.length > 2 && <nav className="bl-toc" aria-labelledby="bl-ic"><h2 id="bl-ic">İçindekiler</h2><ol>{toc.map((b, i) => <li key={i}><a href={`#${anchor(b.x)}`}>{plain(b.x).replace(/^\d+\.\s+/, '')}</a></li>)}</ol></nav>}
        {arac && <p className="ar-bag"><a className="am-btn" href={`/araclar/${arac.slug}`}>Kendi teknenize göre hesaplayın</a></p>}
        <div className="bl-text">
          {post.govde.map((b, i) => <Block key={i} b={b} products={products} links={links} />)}
          {post.sss?.length > 0 && <section className="am-faq"><h2 id="sorular">Sık sorulan sorular</h2><div>{post.sss.map((x, i) => <details key={i}><summary>{x.s}</summary><p><Rich x={x.c} links={links} /></p></details>)}</div></section>}
          {post.kaynaklar?.length > 0 && <section className="bl-src"><h2>Kaynaklar</h2><ul>{post.kaynaklar.map((k) => <li key={k.url}><a href={k.url} target="_blank" rel="noopener nofollow">{k.ad}</a></li>)}</ul></section>}
          {category && <p><a className="am-btn" href={`/kategori/${category.slug}`}>{category.name} ürünlerini görün</a></p>}
        </div>
      </div>
      {related.length > 0 && <section className="pk-wrap bl-rel"><h2>Bunlar da ilginizi çekebilir</h2><ul className="bl-list">{related.map((p) => <BlogCard key={p.slug} post={p} img={postImage(p, products)} category={names[p.kategori]} h="h3" />)}</ul></section>}
    </article>
  );
}
