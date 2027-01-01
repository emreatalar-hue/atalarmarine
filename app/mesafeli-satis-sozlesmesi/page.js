import { sellerInfo } from '@/lib/shop.js';
import { PAY_DAYS } from '@/lib/shop-rules.js';
import { contractHtml } from '@/lib/legal-docs.js';
import { pageOg } from '@/lib/seo.js';
import PageCrumbs from '@/components/PageCrumbs.js';

export const metadata = { title: 'Mesafeli satış sözleşmesi', description: 'Alıcı ve satıcının hak ve yükümlülükleri: ödeme, teslimat, cayma hakkı, ayıplı ürün ve uyuşmazlıkta başvuru yolları.', alternates: { canonical: '/mesafeli-satis-sozlesmesi' }, openGraph: pageOg('/mesafeli-satis-sozlesmesi') };
export const dynamic = 'force-dynamic';

// Metnin tek kaynağı lib/legal-docs.js: ödeme adımında aynı metin siparişin bilgileriyle doldurulur.
export default function DistanceSale() {
  return (
    <div className="pk-wrap pk-mid pk-legal">
      <PageCrumbs name="Mesafeli satış sözleşmesi" path="/mesafeli-satis-sozlesmesi" />
      <h1>Mesafeli satış sözleşmesi</h1>
      <div dangerouslySetInnerHTML={{ __html: contractHtml({ seller: sellerInfo(), payDays: PAY_DAYS }) }} />
    </div>
  );
}
