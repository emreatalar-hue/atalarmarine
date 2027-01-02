import '../araclar.css';
import { notFound } from 'next/navigation';
import Arac from '@/components/Arac.js';
import AracListe from '@/components/AracListe.js';
import { aracBul } from '@/lib/araclar.js';
import { aracUrunleri } from '@/lib/arac-urun.js';
import { livePosts } from '@/lib/blog.js';
import PageCrumbs from '@/components/PageCrumbs.js';
import { pageOg } from '@/lib/seo.js';
import { waAsk, waHref } from '@/lib/contact.js';
import { sellerInfo } from '@/lib/shop.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const a = aracBul((await params).slug);
  if (!a) return {};
  return { title: a.baslik, description: a.aciklama, alternates: { canonical: `/araclar/${a.slug}` }, openGraph: pageOg(`/araclar/${a.slug}`) };
}

export default async function AracPage({ params }) {
  const a = aracBul((await params).slug);
  if (!a) notFound();
  const urunler = await aracUrunleri(a.urun).catch(() => []);
  const yazi = livePosts().find((p) => p.slug === a.yazi);
  const { mobile } = sellerInfo();
  return (
    <div className="pk-wrap ar">
      <PageCrumbs name={a.ad} path={`/araclar/${a.slug}`} ust={[['Hesaplama araçları', '/araclar']]} />
      <h1>{a.baslik}</h1>
      <p className="pk-lead">{a.kisa}</p>
      <Arac slug={a.slug} urunler={urunler} hepsi={a.hepsi} />
      <section className="ar-nasil">
        <h2>Nasıl hesaplanıyor?</h2>
        {a.nasil.map((t) => <p key={t}>{t}</p>)}
        <p><strong>Dikkat:</strong> {a.sinir}</p>
        <p className="ar-baglar">
          {yazi && <a className="am-more" href={`/blog/${yazi.slug}`}>{yazi.baslik}</a>}
          {mobile && <a className="am-more" href={waHref(mobile, waAsk(`${a.ad} hesabı`))} target="_blank" rel="noopener noreferrer">WhatsApp'tan sorun</a>}
        </p>
      </section>
      <section><h2>Diğer hesaplama araçları</h2><AracListe haric={a.slug} /></section>
    </div>
  );
}
