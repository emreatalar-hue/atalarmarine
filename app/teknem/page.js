import '../araclar/araclar.css';
import PageCrumbs from '@/components/PageCrumbs.js';
import TeknemForm from '@/components/TeknemForm.js';
import { aracUrunleri } from '@/lib/arac-urun.js';
import { pageOg } from '@/lib/seo.js';

export const metadata = {
  title: 'Teknem: Ölçülerinizi Kaydedin',
  description: 'Teknenizin boyunu, enini ve motorunu bir kez yazın. Uygun usturmaça, zehirli boya miktarı ve hesaplama araçları teknenize göre hazır gelsin.',
  alternates: { canonical: '/teknem' },
  openGraph: pageOg('/teknem'),
};
export const dynamic = 'force-dynamic';

export default async function TeknemPage() {
  const [usturmacalar, boyalar] = await Promise.all(['usturmaca', 'boya'].map((k) => aracUrunleri(k).catch(() => [])));
  return (
    <div className="pk-wrap ar tk">
      <PageCrumbs name="Teknem" path="/teknem" />
      <h1>Teknem</h1>
      <p className="pk-lead">Ölçüleri bir kez yazın. Uygun ürünler aşağıda çıksın, hesaplama araçları teknenizle açılsın.</p>
      <TeknemForm usturmacalar={usturmacalar} boyalar={boyalar} />
    </div>
  );
}
