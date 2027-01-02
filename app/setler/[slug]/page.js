import '../setler.css';
import { notFound } from 'next/navigation';
import PageCrumbs from '@/components/PageCrumbs.js';
import SetListe from '@/components/SetListe.js';
import SetSepet from '@/components/SetSepet.js';
import { aracBul } from '@/lib/araclar.js';
import { setler } from '@/lib/set-urun.js';
import { setBul } from '@/lib/setler.js';
import { pageOg } from '@/lib/seo.js';
import { waAsk, waHref } from '@/lib/contact.js';
import { sellerInfo } from '@/lib/shop.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const s = setBul((await params).slug);
  if (!s) return {};
  const satilir = (await setler().catch(() => [])).some((x) => x.slug === s.slug);
  return { title: s.baslik, description: s.aciklama, alternates: { canonical: `/setler/${s.slug}` }, openGraph: pageOg(`/setler/${s.slug}`), ...(satilir ? {} : { robots: { index: false, follow: true } }) };
}

export default async function SetPage({ params }) {
  const tanim = setBul((await params).slug);
  if (!tanim) notFound();
  const list = await setler();
  const set = list.find((s) => s.slug === tanim.slug);
  const diger = list.filter((s) => s.slug !== tanim.slug);
  const arac = aracBul(tanim.arac);
  const { mobile } = sellerInfo();
  return (
    <div className="pk-wrap st">
      <PageCrumbs name={tanim.ad} path={`/setler/${tanim.slug}`} ust={[['Hazır setler', '/setler']]} />
      <h1>{tanim.ad}</h1>
      <p className="pk-lead">{tanim.kime}</p>
      {set ? <SetSepet set={set} /> : <p className="st-yok">Bu setin bir parçası şu an stokta yok. Aşağıdaki setlere bakın ya da bize yazın, yerine uygun parçayı birlikte bulalım.</p>}
      <section className="st-dikkat">
        <h2>Almadan önce</h2>
        <p>{tanim.dikkat}</p>
        <p className="st-baglar">
          {arac && <a className="am-more" href={`/araclar/${arac.slug}`}>{arac.baslik} Hesaplayın</a>}
          {mobile && <a className="am-more" href={waHref(mobile, waAsk(tanim.ad))} target="_blank" rel="noopener noreferrer">WhatsApp'tan sorun</a>}
        </p>
      </section>
      {diger.length > 0 && <section><h2>Diğer setler</h2><SetListe setler={diger} /></section>}
    </div>
  );
}
