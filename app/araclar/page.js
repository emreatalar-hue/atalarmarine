import './araclar.css';
import AracListe from '@/components/AracListe.js';
import PageCrumbs from '@/components/PageCrumbs.js';
import { pageOg } from '@/lib/seo.js';

export const metadata = {
  title: 'Tekne Hesaplama Araçları',
  description: 'Zincir boyu, usturmaça ölçüsü, zehirli boya, akü kapasitesi, güneş paneli ve kablo kesiti hesaplama araçları. Ölçünüzü yazın, uygun ürünü görün.',
  alternates: { canonical: '/araclar' },
  openGraph: pageOg('/araclar'),
};

export default function AraclarPage() {
  return (
    <div className="pk-wrap ar">
      <PageCrumbs name="Hesaplama araçları" path="/araclar" />
      <h1>Tekne hesaplama araçları</h1>
      <p className="pk-lead">Teknenizin ölçüsünü ya da cihazınızın değerini yazın. Araç hesabı yapar, sonuca uyan stoktaki ürünleri altında listeler.</p>
      <p className="ar-bag"><a href="/teknem">Teknenizi kaydedin, araçlar ölçülerinizle açılsın</a></p>
      <AracListe h="h2" />
    </div>
  );
}
