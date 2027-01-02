import PageCrumbs from '@/components/PageCrumbs.js';
import ProductTile from '@/components/ProductTile.js';
import { dusenler, uygunFiyatli, yeniGelenler, yeniKategoriler, UYGUN_TAVAN, YENI_GUN } from '@/lib/firsat.js';
import { feeText, nf, priceText, thresholdText } from '@/lib/ui-money.js';
import { pageOg } from '@/lib/seo.js';

export const dynamic = 'force-dynamic';
export async function generateMetadata({ searchParams }) {
  const k = (await searchParams).kategori;
  return {
    title: 'Yeni Gelenler ve Fırsatlar',
    description: 'Atalar Marine’e yeni eklenen tekne malzemeleri, fiyatı düşen ürünler ve kargosu ücretsiz uygun fiyatlı seçimler. Liste her gün yenilenir.',
    alternates: { canonical: '/yeni-ve-firsatlar' },
    openGraph: pageOg('/yeni-ve-firsatlar'),
    ...(k ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function YeniPage({ searchParams }) {
  const istek = (await searchParams).kategori;
  const kats = await yeniKategoriler().catch(() => []);
  const kat = kats.find((k) => k.slug === istek) || null;
  const [yeni, dusen, uygun] = await Promise.all([yeniGelenler(kat?.slug || '').catch(() => []), kat ? [] : dusenler().catch(() => []), kat ? [] : uygunFiyatli().catch(() => [])]);
  const toplam = kats.reduce((s, k) => s + k.n, 0);
  return (
    <div className="pk-wrap yf">
      <PageCrumbs name="Yeni gelenler ve fırsatlar" path="/yeni-ve-firsatlar" />
      <h1>Yeni gelenler ve fırsatlar</h1>
      {!kat && <nav className="ar-bag" aria-label="Bu sayfada"><a href="#yeni">Yeni gelenler</a>{dusen.length > 0 && <a href="#dusen">Fiyatı düşenler</a>}{uygun.length > 0 && <a href="#uygun">Kargosu ücretsiz, uygun fiyatlı</a>}</nav>}
      <section id="yeni">
        <h2>{kat ? `Yeni gelenler: ${kat.name}` : 'Yeni gelenler'}</h2>
        {toplam > 0 && <p>Son {YENI_GUN} günde {nf(kat ? kat.n : toplam)} yeni ürün ekledik. {kat ? <>{kat.n > yeni.length && `En yeni ${nf(yeni.length)} tanesi aşağıda. `}<a href={`/kategori/${kat.slug}`}>Bütün {kat.name} ürünleri</a></> : 'Kategori seçin ya da bugünün karışımına bakın.'}</p>}
        {kats.length > 1 && (
          <details className="yf-kat" open={Boolean(kat)}>
            <summary className="am-btn is-line">Kategori seçin</summary>
            <ul><li><a href="/yeni-ve-firsatlar" aria-current={kat ? undefined : 'page'}>Karışık</a></li>{kats.map((k) => <li key={k.slug}><a href={`/yeni-ve-firsatlar?kategori=${k.slug}`} aria-current={kat?.slug === k.slug ? 'page' : undefined}>{k.name} <small>{nf(k.n)}</small></a></li>)}</ul>
          </details>
        )}
        {yeni.length ? <ul className="am-tiles is-four">{yeni.map((p) => <ProductTile key={p.id} p={p} sizes="(max-width: 760px) 45vw, 340px" />)}</ul> : <p>Son {YENI_GUN} günde yeni ürün eklenmedi. <a href="/#kategoriler">Kategorilere bakın</a>.</p>}
      </section>
      {dusen.length > 0 && (
        <section id="dusen">
          <h2>Fiyatı düşenler</h2>
          <p>Bugünkü fiyatı, düşmeden önceki 30 günün en düşük fiyatından en az yüzde 5 ucuz olan ürünler.</p>
          <ul className="am-tiles is-four">{dusen.map((p) => <ProductTile key={p.id} p={{ ...p, note: `Önceki 30 günün en düşük fiyatı: ${priceText(p.onceki)}` }} sizes="(max-width: 760px) 45vw, 340px" />)}</ul>
        </section>
      )}
      {uygun.length > 0 && (
        <section id="uygun">
          <h2>Kargosu ücretsiz, uygun fiyatlı</h2>
          <p>{thresholdText()} ile {priceText(UYGUN_TAVAN)} arasında, {feeText()} kargo ücreti ödemeden alacağınız ürünler. Seçim her gün değişir.</p>
          <ul className="am-tiles is-four">{uygun.map((p) => <ProductTile key={p.id} p={p} sizes="(max-width: 760px) 45vw, 340px" />)}</ul>
        </section>
      )}
    </div>
  );
}
