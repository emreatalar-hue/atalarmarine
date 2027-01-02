import './setler.css';
import PageCrumbs from '@/components/PageCrumbs.js';
import SetListe from '@/components/SetListe.js';
import { setler } from '@/lib/set-urun.js';
import { pageOg } from '@/lib/seo.js';

export const metadata = {
  title: 'Hazır Tekne Setleri',
  description: 'Demirleme, güneş enerjisi, kışlama, güvenlik ve marina bağlama setleri. Birbirine uyan parçalar tek listede; adetleri değiştirin, seti sepete ekleyin.',
  alternates: { canonical: '/setler' },
  openGraph: pageOg('/setler'),
};
export const dynamic = 'force-dynamic';

export default async function SetlerPage() {
  const list = await setler();
  return (
    <div className="pk-wrap st">
      <PageCrumbs name="Hazır setler" path="/setler" />
      <h1>Hazır tekne setleri</h1>
      <p className="pk-lead">Birlikte kullanılan parçaları birbirine uyacak biçimde seçtik. İstemediğinizi çıkarın, adetleri değiştirin, kalanını tek tuşla sepete ekleyin. Ana parçalar birlikteyse kargo ücretsiz.</p>
      {list.length ? <SetListe setler={list} h="h2" genis /> : <p>Setlerdeki parçalar şu an stokta yok. <a href="/#kategoriler">Kategorilere bakın</a>.</p>}
    </div>
  );
}
