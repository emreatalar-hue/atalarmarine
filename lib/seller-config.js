// Satıcı bilgileri. Ortam değişkenleri (SATICI_*) tanımlıysa onlar kullanılır; değilse buradaki bilgiler geçerlidir.
// Kaynak: https://magaza.atalarmakina.com/iletisim (2026-12-24)
// Havale hesapları (IBAN) yalnız BANKA_HESAPLARI ortam değişkeninden okunur; kodda hesap bilgisi tutulmaz.
export const SELLER = {
  title: 'Atalar İleri Teknoloji Makina Sanayi ve Ticaret Limited Şirketi',
  address: 'Mansuroğlu Mah. 288 Sokak No: 31-A Demir Plaza, Bayraklı / İzmir',
  phone: '+90 (232) 504 86 33',
  mobile: '+90 (532) 171 48 64', // iletişim hattı (WhatsApp)
  email: 'info@atalarmakina.com',
  taxOffice: 'Bornova',
  taxNo: '0950615142',
  tradeRegistry: '232499',
  mersis: '', // bilinmiyor: boş bırakıldı (uydurulmaz); SATICI_MERSIS ile verilir
  kep: '', // kayıtlı elektronik posta adresi; bilinmiyor (uydurulmaz), SATICI_KEP ile verilir
  chamber: '', // kayıtlı olunan meslek odası (ör. "… Ticaret Odası"); bilinmiyor (uydurulmaz), SATICI_ODA ile verilir
  chamberUrl: '', // meslek odasının davranış kuralları bağlantısı (isteğe bağlı, https); SATICI_ODA_URL ile verilir
  hours: 'Hafta içi 09:00–18:00', // müşteri hizmetleri çalışma saatleri
};
