import { paySentence } from '@/lib/pay-text.js';
import { cardProvider } from '@/lib/payments/index.js';
import { menuGroups } from '@/lib/catalog.js';
import { feeText, nbspTL, thresholdText } from '@/lib/ui-money.js';
import { setKargoText } from '@/lib/shipping.js';
import { toDepartments } from '@/lib/departments.js';
import { sellerInfo } from '@/lib/shop.js';
import { SHIP_WITHIN, WITHDRAWAL_DAYS } from '@/lib/policy.js';
import { AGIR_ZINCIR_NOTU } from '@/lib/zincir.js';
import { SITE_NAME } from '@/lib/brand.js';
import { pageOg } from '@/lib/seo.js';
import PageCrumbs from '@/components/PageCrumbs.js';

export const metadata = {
  title: 'Hakkımızda',
  description: 'Atalar Marine: İzmir Bayraklı\'da dıştan takma motor, şişme bot, su altı scooterı ve tekne malzemesi. KDV dahil fiyat ve güvenli ödeme.',
  alternates: { canonical: '/hakkimizda' },
  openGraph: pageOg('/hakkimizda'),
};
export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const s = sellerInfo();
  // Kategoriler veritabanından (yalnız ürünü olanlar); veritabanına ulaşılamazsa bölüm gösterilmez.
  const depts = toDepartments(await menuGroups().catch(() => []));
  return (
    <div className="pk-wrap pk-mid pk-legal pk-info">
      <PageCrumbs name="Hakkımızda" path="/hakkimizda" />
      <h1>Hakkımızda</h1>
      <p className="pk-lead">{SITE_NAME} bir denizcilik mağazası: dıştan takma motordan sintine pompasına, şişme bottan su altı scooterına kadar teknede işinize yarayacak ürünleri tek yerde topluyoruz.</p>
      <p>{s.address ? <>Adresimiz: {s.address}. </> : null}Gelmeden önce ararsanız görmek istediğiniz ürünü birlikte teyit ederiz. Fiyat ve stok bilgileri her gün tedarikçi kataloglarıyla karşılaştırılıp güncellenir.</p>
      {s.title && <p>{SITE_NAME}, {s.title} tarafından işletilir. Vergi dairesi, sicil ve çalışma saatleri <a href="/iletisim">iletişim sayfasında</a> yer alır.</p>}

      <h2>Alışverişte bilmeniz gerekenler</h2>
      <ul>
        <li><strong>Fiyat:</strong> Fiyatlar TL&apos;dir ve KDV dahildir. Honda, Yamaha, Tohatsu, Parsun ve Suzuki dıştan takma motorlarda fiyatı teklifle bildiririz.</li>
        <li><strong>Ödeme:</strong> {paySentence()}{cardProvider() && ' Kart bilgilerinizi ödeme kuruluşunun güvenli ekranına yazarsınız; sitemizde saklanmaz.'}</li>
        <li><strong>Kargo:</strong> Birim fiyatı {thresholdText()} ve üzeri olan ürünlerde ücretsizdir. {thresholdText()} altındaki her ürün için, adetten bağımsız {feeText()} eklenir ve sepette ayrı satırda gösterilir. {nbspTL(setKargoText())} {AGIR_ZINCIR_NOTU}</li>
        <li><strong>Gönderim:</strong> Siparişler, ödemeniz onaylandıktan sonra <span className="am-nowrap">{SHIP_WITHIN}</span> içinde kargoya verilir.</li>
        <li><strong>İade:</strong> Teslimden itibaren {WITHDRAWAL_DAYS} gün içinde cayma hakkınızı kullanabilirsiniz. Ayrıntılar: <a href="/iade-ve-cayma">İade ve cayma hakkı</a>.</li>
      </ul>

      {depts.length > 0 && (
        <>
          <h2>Ürünlerimiz</h2>
          <div className="pk-about-depts">
            {depts.map((d) => (
              <section key={d.key} className="pk-about-dept">
                <h3>{d.name}</h3>
                <ul>{d.items.map((c) => <li key={c.slug}><a href={`/kategori/${c.slug}`}>{c.name}</a></li>)}</ul>
              </section>
            ))}
          </div>
        </>
      )}

      <h2>Seçerken yardım isteyin</h2>
      <p>Hangi motorun teknenize uyduğundan ya da eski parçanızın karşılığından emin değilseniz <a href="/iletisim">bize yazın</a>. Firmanız için toplu alım yapacaksanız <a href="/teklif">teklif formunu</a> kullanabilirsiniz.</p>
    </div>
  );
}
