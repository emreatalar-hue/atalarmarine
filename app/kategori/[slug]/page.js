import { notFound } from 'next/navigation';
import '../../kategori.css';
import CategoryView from '@/components/CategoryView.js';
import { headers } from 'next/headers';
import { categoryPage, categoryMeta, groupThumbs, departmentOf, guidePicks, hasStock, menuGroups } from '@/lib/catalog.js';
import { DEPARTMENTS } from '@/lib/departments.js';
import { categoryContent, categoryPhoto, faqLd } from '@/lib/category-content.js';
import { categoryFallback, categoryDescription, categoryCrumbLd, pageOg } from '@/lib/seo.js';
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
  if (isFiltered(parseCatFilters(sp))) return { title: `${name} fiyatları`, robots: { index: false, follow: true }, alternates: { canonical: `/kategori/${slug}` }, openGraph: pageOg(`/kategori/${slug}`) };
  const content = categoryContent(slug);
  // Her sayfa kendi adresini canonical gösterir (1. sayfa yalın adres); başlıkta sayfa numarası yer alır.
  const suffix = page > 1 ? `, sayfa ${page}` : '';
  // Başlık ve açıklama içerik dosyasından; yoksa kategori yazısından (düz metin, ≤155 karakter). 2. sayfadan sonra şablon (açıklama tekrar etmesin).
  const fallback = categoryFallback(slug, [name], page);
  const cat = page === 1 && !content.description ? await categoryMeta(slug).catch(() => null) : null;
  return {
    title: `${content.title || `${name} fiyatları`}${suffix}`,
    description: page === 1 && content.description ? content.description : categoryDescription(cat?.description_html, fallback),
    alternates: { canonical: pageHref(`/kategori/${slug}`, page) },
    openGraph: pageOg(pageHref(`/kategori/${slug}`, page)),
    ...((await hasStock(slug).catch(() => true)) ? {} : { robots: { index: false, follow: true } }),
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
  // Ürünü olmayan kategori: aynı başlıktaki dolu kategorilere bağlantı.
  const mates = data.stock > 0 ? [] : DEPARTMENTS.find((d) => d.groups.includes(slug))?.groups || [];
  const near = mates.length ? (await menuGroups().catch(() => [])).filter((c) => mates.includes(c.slug)).map((c) => ({ href: `/kategori/${c.slug}`, name: c.name })) : [];
  // Rehber yalnız süzgeçsiz 1. sayfada; ızgara görünümü süzgeç sayılmaz.
  const plain = page === 1 && !isFiltered({ ...filters, gorunum: undefined });
  const [thumbs, dept, picks] = await Promise.all([
    groupThumbs(slug).catch(() => ({})),
    departmentOf(slug).catch(() => null),
    plain && data.total > 0 ? guidePicks(slug).catch(() => []) : [],
  ]);
  const nonce = (await headers()).get('x-nonce') || undefined;
  // Sorular yalnız sayfada görünüyorsa (1. sayfa, süzgeçsiz) yapılandırılmış veriye yazılır.
  const ld = [categoryCrumbLd(process.env.APP_URL || 'https://atalarmarine.com', data.category), plain ? faqLd(content.sss) : null].filter(Boolean);
  return (
    <>
      {ld.map((x) => <script key={x['@type']} type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(x).replace(/</g, '\\u003c') }} />)}
      <CategoryView data={data} content={content} image={categoryPhoto(slug)} thumbs={thumbs} near={near} dept={dept} picks={picks} />
    </>
  );
}
