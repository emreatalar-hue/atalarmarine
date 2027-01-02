// Hazır setler (/setler; Emre'nin kararı, 2027-01-02). Set indirimi yoktur: fiyat, içindeki ürünlerin güncel fiyat toplamıdır. Kargo: sepette
// setin zorunlu (ana) parçaları birlikteyse set parçalarından kargo ücreti alınmaz (sepetSetleri; Emre'nin kararı, 2027-01-02: "hazır setlerde kargo ücreti alma"). adaylar: aynı işi gören ürün kodları, stokta olan ilki gösterilir. Zorunlu parçası
// kalmayan set listeden kalkar. Uyum (gerilim, çap, akım) parçanın ürün sayfasındaki değerle doğrulanmıştır; kod değiştirilirken yeniden bakılır.
export const SETLER = Object.freeze([
  {
    slug: 'demirleme-seti', ad: 'Demirleme seti, 6 mm zincirli', baslik: 'Demirleme seti: çıpa, 6 mm zincir ve kilit',
    kisa: '7,5 kg Delta çıpa, 20 m paslanmaz kalibre zincir, kilit ve metre işareti.',
    aciklama: 'Delta çıpa, 6 mm DIN 766 paslanmaz zincir, çıpa kilidi ve zincir işaretleme kiti tek listede. Zincir boyunu değiştirin, seti sepete ekleyin.',
    kime: 'Sığ koylarda kısa süre demirleyen, ırgatı 6 mm DIN 766 zincirle çalışan ya da zinciri elle toplanan küçük tekneler için.',
    parcalar: [
      { ad: 'Çıpa', neden: 'Delta biçimi baş makarasına düzgün oturur, kum ve çamurda iyi tutar.', adet: 1, adaylar: ['0136291', '0213082'], zorunlu: true },
      { ad: 'Zincir', neden: '20 metre, sakin havada kısa duruş içindir: baş yüksekliği dahil 4 metrede 5 kat kaloma verir. Aynı yerde gecelemek için 28 metre (7 kat) gerekir, metreyi buna göre artırın.', adet: 20, adaylar: ['0271206', '0136706'], zorunlu: true },
      { ad: 'Çıpa kilidi', neden: '6-8 mm zincir için. Çıpayla zinciri birbirine bağlar; pimini telle emniyete alın.', adet: 1, adaylar: ['0136801'], zorunlu: true },
      { ad: 'Metre işareti', neden: 'Kaç metre zincir döktüğünüzü baş üstünden sayarsınız.', adet: 1, adaylar: ['0136506K', '0136506S', '0136506M', '0243006', '0243026'] },
    ],
    dikkat: 'Çıpa ağırlığını teknenizin boyuna, ağırlığına ve çıpa üreticisinin tablosuna göre kontrol edin. Irgatınızın kavaletası 6 mm DIN 766 değilse zinciri değiştirin.',
    arac: 'zincir-boyu',
  },
  {
    slug: 'gunes-enerjisi-seti', ad: '12 V güneş enerjisi seti, 210 W', baslik: '12 V tekne güneş enerjisi seti: 210 W panel, MPPT, lityum akü',
    kisa: '210 W panel, MPPT şarj cihazı, 100 Ah lityum akü, panel kablosu ve sigorta.',
    aciklama: '210 W güneş paneli, MPPT şarj cihazı, 12,8 V 100 Ah lityum akü, MC4 kablo ve akü sigortası. Gerilim ve akım değerleri birbirine uygun seçildi.',
    kime: 'Demirde buzdolabını, ışıkları ve telefonları motor çalıştırmadan beslemek isteyen 12 V tesisatlı tekneler için.',
    parcalar: [
      { ad: 'Güneş paneli', neden: 'Muğla ortalamasıyla, gölgesiz yerde ağustosta günde yaklaşık 79 Ah üretir.', adet: 1, adaylar: ['SLRPNL0210'], zorunlu: true },
      { ad: 'Şarj cihazı', neden: 'Panelin 22,56 V açık devre gerilimi cihazın sınırının çok altındadır; 210 W için 20 A çıkış yeterlidir.', adet: 1, adaylar: ['1564349', 'SLRSKC201224MPPT', 'SLRSKC301224MPPT'], zorunlu: true },
      { ad: 'Akü', neden: 'LiFePO4, 1.280 Wh. Yüzde 80 kullanımla yaklaşık 80 Ah verir.', adet: 1, adaylar: ['PNTBAT128100LTY'], zorunlu: true },
      { ad: 'Panel kablosu', neden: 'Tek damarlı, 6 mm², 5 metre, iki ucu MC4. Artı ve eksi için iki adet gerekir; şarj cihazına giren uçtaki fiş kesilir.', adet: 2, adaylar: ['1564192'] },
      { ad: 'Sigorta yuvası', neden: 'Şarj cihazı ile akü arasına, akünün artı kutbuna yakın takılır.', adet: 1, adaylar: ['1564467'] },
      { ad: 'Sigorta, 30 A', neden: 'MIDI tip, yuvaya cıvatayla bağlanır. Arkasındaki kablo en az 6 mm² olmalıdır.', adet: 1, adaylar: ['1465250'] },
    ],
    dikkat: 'Şarj cihazı ile akü arasındaki kablo sete dahil değildir, mesafeye göre seçilir. Şarj cihazını LiFePO4 programına alın. Önce akü, sonra panel bağlanır. Lityum aküyü teknedeki kurşun aküyle paralel bağlamayın; montajı deniz elektrikçisine yaptırın.',
    arac: 'gunes-paneli',
  },
  {
    slug: 'kislama-seti', ad: 'Kışlama seti', baslik: 'Tekne kışlama seti: nem alıcı, akü şarjı, gres ve motor yıkama',
    kisa: 'Nem alıcı ve yedeği, akü şarj cihazı, marin gres, motor yıkama aparatı ve şampuan.',
    aciklama: 'Kışın bağlı ya da karada kalan tekne için nem alıcı, 12 V akü şarj cihazı, marin gres, dıştan takma motor yıkama aparatı ve tekne şampuanı.',
    kime: 'Dıştan takma motorlu teknesini aylarca bağlı ya da karada bırakacaklar için.',
    parcalar: [
      { ad: 'Nem alıcı', neden: 'Kapalı kabinde havadaki nemi çeker, küf kokusunu azaltır.', adet: 1, adaylar: ['6543541', '6543460'], zorunlu: true },
      { ad: 'Nem alıcı yedeği', neden: 'Kristaller kış bitmeden tükenebilir, yedeğini hazır bulundurun.', adet: 1, adaylar: ['6543540', '6543544'] },
      { ad: 'Akü şarj cihazı', neden: 'Prizden beslenir, bekleyen 12 V akünün dolu kalmasına yardım eder.', adet: 1, adaylar: ['1564153', '1564154'], zorunlu: true },
      { ad: 'Marin gres', neden: 'Akü kutup başları, cıvatalar ve dümen kablosu için.', adet: 1, adaylar: ['6536090', '6604078'] },
      { ad: 'Motor yıkama aparatı', neden: 'Hortumla bağlanır, motoru karada tatlı suyla yıkarsınız.', adet: 1, adaylar: ['4735355', '4813013', '4735350'] },
      { ad: 'Tekne şampuanı', neden: 'Kapatmadan önce tuzu bordadan ve güverteden almak için.', adet: 1, adaylar: ['6666125', '6604003', '6536166'] },
    ],
    dikkat: 'Motorun kış bakımı (yağ, yakıt sistemi, soğutma suyu) motorun kılavuzuna göre yapılır. Yıkama aparatının su girişlerinize uyduğunu ölçün. Şarj sırasında akü bölmesini havalandırın.',
    arac: '',
  },
  {
    slug: 'guvenlik-seti', ad: 'Güvenlik seti, 4 yetişkin', baslik: 'Tekne güvenlik seti: 4 can yeleği, can simidi, yangın söndürücü',
    kisa: 'Dört can yeleği, nal can simidi seti, yangın söndürücü, yangın battaniyesi ve korna.',
    aciklama: 'Dört yetişkin için 150 N can yeleği, nal can simidi seti, kuru tozlu yangın söndürücü, yangın battaniyesi ve sprey havalı korna tek listede.',
    kime: 'Teknesini yeni alan ya da eski güvenlik donanımını yenileyen dört kişilik ekip için. Yelek sayısını kişi sayınıza göre değiştirin.',
    parcalar: [
      { ad: 'Can yeleği, yetişkin', neden: 'EN ISO 12402-3, 150 N, 40 kg üzeri. Her kişiye bir tane.', adet: 4, adaylar: ['2236462'], zorunlu: true },
      { ad: 'Nal can simidi seti', neden: 'Denize düşene hemen atılacak biçimde kıça yakın asılır.', adet: 1, adaylar: ['2236421', '2236423', '2236422'], zorunlu: true },
      { ad: 'Yangın söndürücü', neden: '1 kg kuru kimyevi toz, 5A 34B C sınıfı.', adet: 1, adaylar: ['2936451'], zorunlu: true },
      { ad: 'Yangın battaniyesi', neden: 'Ocakta başlayan küçük yangının üzerine örtülür.', adet: 1, adaylar: ['2936118'] },
      { ad: 'Havalı korna', neden: 'Akü bittiğinde de ses verir; elde taşınır.', adet: 1, adaylar: ['2136459'] },
    ],
    dikkat: 'Bu set, zorunlu donanım listesinin yerini tutmaz. Teknenizde bulunması gerekenler boya, sefer bölgesine ve kişi sayısına göre değişir; liman başkanlığından öğrenin. Çocuklar için kilosuna uygun yelek ayrıca alınır.',
    arac: '',
  },
  {
    slug: 'baglama-seti', ad: 'Marina bağlama seti, 8-9 m tekne', baslik: 'Marina bağlama seti: 6 usturmaça, 4 halat, 2 esnetici',
    kisa: 'Altı usturmaça, dört adet gözlü bağlama halatı ve iki halat esnetici.',
    aciklama: '8-9 metrelik tekne için altı adet 21 x 62 cm usturmaça, dört adet 14 mm gözlü bağlama halatı ve iki galvanizli esnetici. Adetleri değiştirebilirsiniz.',
    kime: 'Korunaklı marinada kıçtankara bağlanan 8-9 metrelik tekneler için.',
    parcalar: [
      { ad: 'Usturmaça', neden: 'Her bordaya üç adet, 21 cm çap. Rüzgâra açık yerde kışlıyorsanız her bordada dörde çıkarın.', adet: 6, adaylar: ['3329168'], zorunlu: true },
      { ad: 'Bağlama halatı', neden: '14 mm, hazır gözlü. İkisi kıça, ikisi baş tarafa ya da yedeğe.', adet: 4, adaylar: ['0636443', '0743014'], zorunlu: true },
      { ad: 'Halat esnetici', neden: 'Soluganda koç boynuzuna binen darbeyi yumuşatır.', adet: 2, adaylar: ['0213149', '0213150'] },
    ],
    dikkat: 'Halatı, esnetici koptuğunda da tekneyi tutacak biçimde bağlayın. Ağır ya da yüksek bordalı teknede bir ölçü büyük usturmaça seçin.',
    arac: 'usturmaca-olcusu',
  },
]);
export const setBul = (slug) => SETLER.find((s) => s.slug === slug) || null;

/**
 * Sepetteki set parçaları: Map(ürün kodu → set). Setin zorunlu parçalarının hepsi (adaylarından biriyle) sepetteyse setin sepetteki bütün
 * parçaları o sete sayılır. Bir ürün tek sete sayılır.
 */
export function sepetSetleri(skus) {
  const out = new Map();
  for (const s of SETLER) {
    const bos = (k) => skus.includes(k) && !out.has(k);
    if (!s.parcalar.filter((p) => p.zorunlu).every((p) => p.adaylar.some(bos))) continue;
    for (const k of s.parcalar.flatMap((p) => p.adaylar).filter(bos)) out.set(k, s);
  }
  return out;
}

/** Setin parçalarına stoktaki ilk adayı bağlar. urunler: Map(sku → ürün). null: zorunlu parçası yok, set gösterilmez. */
export function setKur(set, urunler) {
  const parcalar = [];
  for (const { adaylar, zorunlu, ...p } of set.parcalar) {
    const urun = adaylar.map((s) => urunler.get(s)).find((u) => u && u.price > 0 && u.max >= p.adet);
    if (urun) parcalar.push({ ...p, ana: Boolean(zorunlu), urun });
    else if (zorunlu) return null;
  }
  return { ...set, parcalar };
}
/** Seçilen parçaların tutarı, kargosu ve ağırlığı: [{ urun, adet }]. tam: ana parçaların hepsi seçili, kargo ücretsiz (sepetle aynı). */
export function setToplam(satirlar, tam = false) {
  const ara = satirlar.reduce((s, x) => s + Math.round(x.urun.price * 100) * x.adet, 0) / 100;
  const kg = satirlar.reduce((s, x) => s + (x.urun.kg || 0) * x.adet, 0);
  return { ara, kargo: tam ? 0 : satirlar.reduce((s, x) => s + x.urun.kargo, 0), kg };
}
