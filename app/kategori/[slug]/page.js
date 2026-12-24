import { notFound } from 'next/navigation';
import CategoryView from '@/components/CategoryView.js';
import { headers } from 'next/headers';
import { categoryPage, categoryMeta, groupThumbs } from '@/lib/catalog.js';
import { categoryContent, categoryImage, faqLd } from '@/lib/category-content.js';
import { categoryDescription, categoryCrumbLd } from '@/lib/seo.js';
import groups from '@/lib/sync/groups.js';
import { parsePage, pageHref, parseCatFilters, isFiltered } from '@/lib/rows.js';

export const dynamic = 'force-dynamic';
const allLabels = Object.fromEntries(groups.map((g) => [g.slug, g.name]));

export async function generateMetadata({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = parsePage(sp.sayfa) || 1;
  const name = Object.hasOwn(allLabels, slug) ? allLabels[slug] : null;
  if (!name) return {};
  // Süzülmüş adresler dizine alınmaz; canonical yalın kategori sayfasıdır.
  if (isFiltered(parseCatFilters(sp))) return { title: `${name} fiyatları`, robots: { index: false, follow: true }, alternates: { canonical: `/kategori/${slug}` } };
  const content = categoryContent(slug);
  // Her sayfa kendi adresini canonical gösterir (1. sayfa yalın adres); başlıkta sayfa numarası yer alır.
  const suffix = page > 1 ? `, sayfa ${page}` : '';
  // Başlık ve açıklama içerik dosyasından; yoksa kategori yazısından (düz metin, ≤155 karakter). 2. sayfadan sonra şablon (açıklama tekrar etmesin).
  const fallback = `${name}: KDV dahil güncel fiyatlar ve stok bilgisi.${page > 1 ? ` Sayfa ${page}.` : ''}`;
  const cat = page === 1 && !content.description ? await categoryMeta(slug).catch(() => null) : null;
  return {
    title: `${content.title || `${name} fiyatları`}${suffix}`,
    description: page === 1 && content.description ? content.description : categoryDescription(cat?.description_html, fallback),
    alternates: { canonical: pageHref(`/kategori/${slug}`, page) },
  };
}

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = parsePage(sp.sayfa);
  const filters = parseCatFilters(sp);
  const data = page && /^[a-z0-9-]{1,60}$/.test(slug) ? await categoryPage(slug, null, page, filters) : null;
  if (!data) notFound();
  const content = categoryContent(slug);
  const thumbs = await groupThumbs(slug).catch(() => ({}));
  const nonce = (await headers()).get('x-nonce') || undefined;
  // Sorular yalnız sayfada görünüyorsa (1. sayfa, süzgeçsiz) yapılandırılmış veriye yazılır.
  const ld = [categoryCrumbLd(process.env.APP_URL || 'https://atalarmarine.com', data.category), page === 1 && !isFiltered(filters) ? faqLd(content.sss) : null].filter(Boolean);
  return (
    <>
      {ld.map((x) => <script key={x['@type']} type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(x).replace(/</g, '\\u003c') }} />)}
      <CategoryView data={data} content={content} image={categoryImage(slug)} thumbs={thumbs} />
    </>
  );
}
