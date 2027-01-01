import { allBrands } from '@/lib/markalar.js';
import { pageOg } from '@/lib/seo.js';
import PageCrumbs from '@/components/PageCrumbs.js';

export const metadata = {
  title: 'Markalar',
  description: 'Atalar Marine’de satılan bütün denizcilik markaları: motor, bot, su altı scooterı, elektronik, güverte ve bakım. Logoya dokunun, markanın ürünlerini görün.',
  alternates: { canonical: '/markalar' },
  openGraph: pageOg('/markalar'),
};
export const dynamic = 'force-dynamic';

const href = (name) => `/ara?q=${encodeURIComponent(name)}`;

export default async function BrandsPage() {
  const { withLogo, textOnly } = await allBrands();
  return (
    <div className="pk-wrap am-brands am-brands-all">
      <PageCrumbs name="Markalar" path="/markalar" />
      <h1>Markalar</h1>
      <p className="pk-lead">Sitemizde {withLogo.length + textOnly.length} markanın ürünleri var. Bir markayı seçin, ürünleri listelensin.</p>
      <ul>
        {withLogo.map((b) => <li key={b.key}><a href={href(b.name)}><img src={`/ana/marka/${b.key}.webp`} width="220" height="100" alt={b.name} loading="lazy" decoding="async" /></a></li>)}
      </ul>
      {textOnly.length > 0 && (
        <>
          <h2>Diğer markalar</h2>
          <ul id="logosuz">{textOnly.map((b) => <li key={b.key}><a href={href(b.name)}>{b.name}</a></li>)}</ul>
        </>
      )}
    </div>
  );
}
