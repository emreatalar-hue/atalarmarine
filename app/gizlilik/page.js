import { sellerInfo } from '@/lib/shop.js';
import { pageOg } from '@/lib/seo.js';
import PageCrumbs from '@/components/PageCrumbs.js';

export const metadata = {
  title: 'Gizlilik ve ödeme güvenliği',
  description: 'Atalar Marine’de kişisel bilgilerin korunması, kartla ödemenin nasıl yapıldığı, kart bilgilerinin neden bizde bulunmadığı ve güvenli alışveriş.',
  alternates: { canonical: '/gizlilik' },
  openGraph: pageOg('/gizlilik'),
};
export const dynamic = 'force-dynamic';

export default function Privacy() {
  const s = sellerInfo();
  return (
    <div className="pk-wrap pk-mid pk-legal">
      <PageCrumbs name="Gizlilik ve ödeme güvenliği" path="/gizlilik" />
      <h1>Gizlilik ve ödeme güvenliği</h1>
      <p>Bu sayfa, {s.title} tarafından işletilen atalarmarine.com’da bilgilerinizin nasıl korunduğunu özetler. Hangi verinin hangi amaçla işlendiği ve haklarınız <a href="/kvkk">KVKK aydınlatma metninde</a>, çerezler <a href="/cerez-politikasi">çerez politikasında</a> ayrıntılı olarak yer alır.</p>

      <h2>Bilgileriniz</h2>
      <ul>
        <li>Siparişi teslim etmek, faturayı düzenlemek ve size ulaşmak için gereken bilgileri isteriz; T.C. kimlik numarası bireysel siparişte istenmez.</li>
        <li>Ad, adres, telefon ve e-posta bilgileriniz veritabanında şifreli tutulur. Parolanız açık hâliyle saklanmaz.</li>
        <li>Bilgilerinizi satmayız ve pazarlama amacıyla başkalarına vermeyiz. Onayınız olmadan kampanya iletisi göndermeyiz.</li>
        <li>Site ile tarayıcınız arasındaki bağlantı HTTPS ile şifrelenir.</li>
      </ul>

      <h2>Kartla ödeme</h2>
      <p>Kart numarası, son kullanma tarihi ve güvenlik kodu atalarmarine.com’a yazılmaz. Siparişi onayladığınızda anlaşmalı ödeme kuruluşunun güvenli ödeme ekranı açılır; bilgileri oraya girersiniz. Kart bilgileriniz bize ulaşmaz ve sitemizde saklanmaz. Bize yalnız ödemenin sonucu, tutarı ve işlem numarası iletilir. İade gerektiğinde tutar, ödeme yaptığınız karta geri gönderilir.</p>

      <h2>Havale / EFT</h2>
      <p>Hesap bilgilerimiz sipariş oluştuktan sonra yalnız sipariş sayfanızda ve sipariş e-postanızda gösterilir. Telefon ya da mesajla farklı bir IBAN bildirilirse ödeme yapmadan önce bizi arayın{s.phone ? `: ${s.phone}` : ''}.</p>

      <h2>Kendinizi koruyun</h2>
      <ul>
        <li>Adres çubuğunda <strong>atalarmarine.com</strong> yazdığını denetleyin.</li>
        <li>Kart bilgisi, banka parolası ya da tek kullanımlık kodu telefonda, WhatsApp’ta veya e-postada istemeyiz.</li>
        <li>Sipariş sayfanızın bağlantısı size özeldir; başkasıyla paylaşmayın.</li>
      </ul>

      <h2>İletişim</h2>
      <p>Gizlilikle ilgili sorularınız için {s.email ? <a href={`mailto:${s.email}`}>{s.email}</a> : <a href="/iletisim">iletişim sayfamızdan</a>} üzerinden bize ulaşabilirsiniz.</p>
    </div>
  );
}
