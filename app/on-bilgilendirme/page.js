import { sellerInfo } from '@/lib/shop.js';
import { PAY_DAYS } from '@/lib/shop-rules.js';
import { preInfoHtml } from '@/lib/legal-docs.js';
import { pageOg } from '@/lib/seo.js';
import PageCrumbs from '@/components/PageCrumbs.js';

export const metadata = { title: 'Ön bilgilendirme formu', description: 'Sipariş öncesi bilgilendirme: satıcı, fiyat ve kargo kuralı, ödeme yöntemleri, teslimat süresi ve 14 günlük cayma hakkı.', alternates: { canonical: '/on-bilgilendirme' }, openGraph: pageOg('/on-bilgilendirme') };
export const dynamic = 'force-dynamic';

// Metnin tek kaynağı lib/legal-docs.js: ödeme adımında aynı metin siparişin bilgileriyle doldurulur.
export default function PreInfo() {
  return (
    <div className="pk-wrap pk-mid pk-legal">
      <PageCrumbs name="Ön bilgilendirme formu" path="/on-bilgilendirme" />
      <h1>Ön bilgilendirme formu</h1>
      <div dangerouslySetInnerHTML={{ __html: preInfoHtml({ seller: sellerInfo(), payDays: PAY_DAYS }) }} />
    </div>
  );
}
