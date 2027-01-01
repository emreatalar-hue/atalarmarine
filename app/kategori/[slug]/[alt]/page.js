import { notFound } from 'next/navigation';
import '../../../kategori.css';
import CategoryView from '@/components/CategoryView.js';
import { headers } from 'next/headers';
import { categoryPage, groupThumbs, departmentOf, hasStock, subgroupName } from '@/lib/catalog.js';
import { categoryContent } from '@/lib/category-content.js';
import { categoryFallback, subgroupTitle, categoryDescription, categoryCrumbLd, pageOg } from '@/lib/seo.js';
import groups from '@/lib/sync/groups.js';
import subTexts from '@/data/subgroup-texts.json';
import { parsePage, pageHref, parseCatFilters, isFiltered } from '@/lib/rows.js';

export const dynamic = 'force-dynamic';
const allLabels = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
const SLUG = /^[a-z0-9-]{1,60}$/;

export async function generateMetadata({ params, searchParams }) {
  const { slug, alt } = await params;
  const sp = await searchParams;
  const page = parsePage(sp.sayfa) || 1;
  const suffix = page > 1 ? `, sayfa ${page}` : '';
  const group = Object.hasOwn(allLabels, slug) ? allLabels[slug] : null;
  const name = SLUG.test(alt) ? subgroupName(slug, alt) : null;
  if (!group || !name) return {};
  // Süzülmüş adresler dizine alınmaz; canonical yalın alt kategori sayfasıdır.
  if (isFiltered(parseCatFilters(sp))) return { title: subgroupTitle(slug, alt, group, name), robots: { index: false, follow: true }, alternates: { canonical: `/kategori/${slug}/${alt}` }, openGraph: pageOg(`/kategori/${slug}/${alt}`) };
  // Açıklama: içerik dosyasındaki kısa metin, yoksa eski alt kategori metni, yoksa şablon.
  const old = Object.hasOwn(subTexts, slug) && Object.hasOwn(subTexts[slug], alt) ? subTexts[slug][alt] : '';
  const own = page === 1 ? categoryContent(slug).altlar[alt]?.kisa || old : '';
  return {
    title: `${subgroupTitle(slug, alt, group, name)}${suffix}`,
    description: categoryDescription(own, categoryFallback(slug, [group, name], page, alt)),
    alternates: { canonical: pageHref(`/kategori/${slug}/${alt}`, page) },
    openGraph: pageOg(pageHref(`/kategori/${slug}/${alt}`, page)),
    ...((await hasStock(slug, alt).catch(() => true)) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function SubCategoryPage({ params, searchParams }) {
  const { slug, alt } = await params;
  const sp = await searchParams;
  const page = parsePage(sp.sayfa);
  const data = page && SLUG.test(slug) && SLUG.test(alt) ? await categoryPage(slug, alt, page, parseCatFilters(sp)) : null;
  if (!data) notFound();
  const [thumbs, dept] = await Promise.all([groupThumbs(slug).catch(() => ({})), departmentOf(slug).catch(() => null)]);
  const nonce = (await headers()).get('x-nonce') || undefined;
  const crumbLd = categoryCrumbLd(process.env.APP_URL || 'https://atalarmarine.com', data.category, data.sub);
  return (
    <>
      <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd).replace(/</g, '\\u003c') }} />
      <CategoryView data={data} content={categoryContent(slug)} thumbs={thumbs} dept={dept} />
    </>
  );
}
