import { sellerLines } from '@/lib/legal.js';
import { sellerInfo } from '@/lib/shop.js';
import { pageOg } from '@/lib/seo.js';
import PageCrumbs from '@/components/PageCrumbs.js';

export const metadata = {
  title: 'Üyelik sözleşmesi',
  description: 'Atalar Marine üyelik koşulları: hesabın açılması ve kapatılması, tarafların yükümlülükleri, hesap güvenliği ve uyuşmazlık hâlinde başvuru yolları.',
  alternates: { canonical: '/uyelik-sozlesmesi' },
  openGraph: pageOg('/uyelik-sozlesmesi'),
};
export const dynamic = 'force-dynamic';

export default function MembershipTerms() {
  const { rows } = sellerLines();
  const s = sellerInfo();
  return (
    <div className="pk-wrap pk-mid pk-legal">
      <PageCrumbs name="Üyelik sözleşmesi" path="/uyelik-sozlesmesi" />
      <h1>Üyelik sözleşmesi</h1>
      <h2>1. Taraflar</h2>
      <p><strong>Satıcı:</strong></p>
      <table className="pk-specs"><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
      <p><strong>Üye:</strong> atalarmarine.com’da hesap açan gerçek ya da tüzel kişidir.</p>

      <h2>2. Konu</h2>
      <p>Bu sözleşme, siteye üye olma ve üye hesabını kullanma koşullarını düzenler. Üyelik ücretsizdir ve alışveriş için zorunlu değildir; üye olmadan da sipariş verilebilir. Ürün alımlarında her sipariş için ayrıca <a href="/on-bilgilendirme">ön bilgilendirme formu</a> ve <a href="/mesafeli-satis-sozlesmesi">mesafeli satış sözleşmesi</a> geçerlidir.</p>

      <h2>3. Üyeliğin kurulması</h2>
      <p>Üyelik, kayıt formunun doldurulup gönderilmesiyle kurulur. Üye, 18 yaşını doldurduğunu ya da tüzel kişi adına işlem yapmaya yetkili olduğunu ve verdiği bilgilerin doğru olduğunu kabul eder.</p>

      <h2>4. Üyenin yükümlülükleri</h2>
      <ul>
        <li>Parolasını kimseyle paylaşmaz. Hesabının izinsiz kullanıldığını fark ederse parolasını değiştirir ve satıcıya bildirir.</li>
        <li>Bilgileri değiştiğinde hesabını günceller.</li>
        <li>Değerlendirme ve soru bölümlerinde hukuka aykırı, yanıltıcı ya da başkalarının haklarını ihlal eden içerik paylaşmaz.</li>
        <li>Sitenin çalışmasını bozacak ya da başkalarının verilerine izinsiz ulaşmaya yönelik işlem yapmaz.</li>
      </ul>

      <h2>5. Satıcının yükümlülükleri</h2>
      <p>Satıcı, üyelik bilgilerini <a href="/kvkk">KVKK aydınlatma metninde</a> açıklanan amaçlarla işler ve güvenliği için gerekli önlemleri alır. Üyenin onayı olmadan ticari elektronik ileti göndermez. Bakım ya da teknik nedenlerle sitenin geçici olarak kapanabilmesi, verilmiş siparişlerden doğan yükümlülükleri ortadan kaldırmaz.</p>

      <h2>6. Fikri haklar</h2>
      <p>Sitedeki metin, tasarım, görsel ve markalar satıcıya ya da ilgili hak sahiplerine aittir; izin alınmadan ticari amaçla kopyalanamaz.</p>

      <h2>7. Üyeliğin sona ermesi</h2>
      <p>Üye, dilediği an{s.email ? <> <a href={`mailto:${s.email}?subject=${encodeURIComponent('Üyelik kapatma')}`}>{s.email}</a> adresine yazarak</> : ''} üyeliğini sona erdirebilir. Satıcı, 4. maddeye aykırılık hâlinde üyeyi bilgilendirerek hesabı askıya alabilir ya da kapatabilir. Üyeliğin sona ermesi, tamamlanmış siparişlerden doğan hakları etkilemez; yasal saklama süresi süren kayıtlar bu süre boyunca tutulur.</p>

      <h2>8. Değişiklik</h2>
      <p>Sözleşme değişirse güncel metin bu sayfada yayımlanır ve yayımlandığı tarihten sonraki kullanımlar için geçerli olur. Değişikliği kabul etmeyen üye üyeliğini sona erdirebilir.</p>

      <h2>9. Uyuşmazlık</h2>
      <p>Türk hukuku uygulanır. Tüketici sıfatını taşıyan üye, Ticaret Bakanlığınca her yıl ilan edilen parasal sınırlar içinde yerleşim yerindeki ya da işlemin yapıldığı yerdeki tüketici hakem heyetine, bu sınırların üzerinde ise arabulucuya başvurduktan sonra tüketici mahkemesine başvurabilir.</p>
    </div>
  );
}
