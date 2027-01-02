// Hesaplama araçlarının listesi ve metinleri (/araclar). yazi: ayrıntılı blog yazısı (yayındaysa bağlanır).
export const ARACLAR = Object.freeze([
  {
    slug: 'zincir-boyu', kat: ['tekne-demirleme-rihtim/zincir-ve-ekipmani'], urun: 'zincir', gorsel: 'set-tekne-demirleme-rihtim', ad: 'Zincir boyu', baslik: 'Kaç metre zincir dökmeliyim?',
    kisa: 'Derinliğe ve havaya göre dökülecek zincir ve salınma dairesi.',
    aciklama: 'Su derinliği, baş yüksekliği ve hava durumunu yazın; dökülecek zincir boyunu, salınma yarıçapını ve zincirin ağırlığını hemen görün.',
    nasil: ['Zincir baş makarasından iner. Bu yüzden derinliğe makaranın sudan yüksekliği eklenir. Gösterge, göndericinin altını ölçüyorsa göndericinin su altındaki payı da katılır.', 'Toplam yükseklik sakin ve kısa duruşta 5, gecelemede 7, sert havada 10 ile çarpılır. Salınma yarıçapı, dökülen boy ile tekne boyunun toplamıdır; gerçek değer bunun biraz altındadır.'],
    sinir: 'Hesap, tamamı zincir olan hat içindir. Zemin, akıntı ve çıpanın tutuşu sonucu değiştirir. Demirin tuttuğunu motorla deneyin ve karadan iki kerterizle izleyin.',
    yazi: 'kac-metre-zincir-kaloma-hesabi', hepsi: ['Zincir ve ekipmanı', '/kategori/tekne-demirleme-rihtim/zincir-ve-ekipmani'],
  },
  {
    slug: 'usturmaca-olcusu', kat: ['tekne-guverte/usturmaca-ve-ekipmani'], urun: 'usturmaca', gorsel: 'arac-usturmaca', ad: 'Usturmaça ölçüsü', baslik: 'Tekneme hangi usturmaça, kaç adet?',
    kisa: 'Tekne boyuna göre usturmaça çapı ve adedi.',
    aciklama: 'Tekne boyunu yazın, silindirik usturmaça için gereken çapı ve adedi görün. Sonuca uyan, stoktaki usturmaçalar altında listelenir.',
    nasil: ['Silindirik usturmaçada yaygın kural, her 4-5 feet tekne boyuna 1 inç çaptır. Metrik karşılığı metre başına 1,7 ile 2,1 cm arasıdır; biz üst değeri alıyoruz. Rüzgâra açık yerde kışlayan tekne için pay bırakıp 2,3 ile çarpıyoruz.', 'Adet için her 3 metreye bir usturmaça, bir bordada en az üç adet sayılır. Açık yerde bir adet eklenir ve en az dört adet olur.'],
    sinir: 'Ağır, yüksek bordalı ya da rüzgâr yüzeyi büyük teknede bir ölçü büyüğünü seçin.',
    yazi: 'usturmaca-olcusu-ve-sayisi-hesabi', hepsi: ['Bütün usturmaçalar', '/kategori/tekne-guverte/usturmaca-ve-ekipmani'],
  },
  {
    slug: 'zehirli-boya', kat: ['tekne-boya-bakim/zehirli-boya'], urun: 'boya', gorsel: 'set-tekne-boya-bakim', ad: 'Zehirli boya', baslik: 'Tekneye kaç litre zehirli boya gider?',
    kisa: 'Gövde tipine ve ölçüye göre yüzey, litre ve kutu sayısı.',
    aciklama: 'Gövde tipini ve ölçüleri seçin; karinanın yaklaşık metrekaresini, gereken zehirli boyayı ve kaç kutu alacağınızı hesaplayın.',
    nasil: ['Motorlu teknede su altı yüzeyi yaklaşık tam boy x en x 0,85, kısa salmalı yelkenlide su hattı boyu x (en + su çekimi) x 0,50, orta su çekimli gövdede aynı çarpımın 0,75 katıdır.', 'Toplam yüzey kat sayısıyla çarpılır. Boyanın en çabuk bittiği su hattına 30 cm genişliğinde bir kat daha eklenir. Litre başına 6,8 m² hazır gelir: kâğıt üzerinde litresi 8,5 m² örten bir boyada, ruloda ve tepside kalan pay düşülünce elde edilen örtme budur.'],
    sinir: 'Örtme değeri boyadan boyaya değişir. Alacağınız boyanın kutusunda yazan metrekareyi kutunun litresine bölün, 0,8 ile çarpıp örtme alanına yazın. Yeni boyanın alttaki boyayla uyumunu da sorun.',
    yazi: 'tekneye-kac-litre-zehirli-boya-gider', hepsi: ['Bütün zehirli boyalar', '/kategori/tekne-boya-bakim/zehirli-boya'],
  },
  {
    slug: 'aku-kapasitesi', kat: ['aku-gunes-enerjisi/jel-agm-aku', 'aku-gunes-enerjisi/lityum-aku'], urun: 'aku', gorsel: 'set-aku-gunes-enerjisi', ad: 'Akü kapasitesi', baslik: 'Teknede kaç Ah akü gerekir?',
    kisa: 'Cihazlarınızı yazın, günlük tüketimi ve akü kapasitesini görün.',
    aciklama: 'Buzdolabı, ışık, hidrofor ve diğer cihazların gücünü ve çalışma saatini yazın; günlük Ah tüketimini ve gereken akü kapasitesini hesaplayın.',
    nasil: ['Her cihazın gücü günlük çalışma saatiyle çarpılır, toplam 12 volta bölünür. Sonuç günlük amper saattir (Ah).', 'Bu değer motorsuz kalacağınız gün sayısıyla çarpılır. AGM ve jel akünün yarısını kullanmak ömrünü korur, bu yüzden 2 ile; lityum demir fosfat akü yüzde 80\'e kadar kullanılabildiği için 1,25 ile çarpılır.'],
    sinir: 'Hazır gelen güç ve saatler örnektir; cihazınızın etiketindeki değeri yazın. İnvertörle çalışan cihazda yaklaşık yüzde 15 pay ekleyin. Birden çok aküyü birlikte bağlarken üreticinin sınırına uyun, farklı tip ve yaştaki aküleri karıştırmayın.',
    yazi: 'teknede-aku-kapasitesi-hesabi', hepsi: ['Aküler ve güneş enerjisi', '/kategori/aku-gunes-enerjisi'],
  },
  {
    slug: 'gunes-paneli', kat: ['aku-gunes-enerjisi/gunes-paneli'], urun: 'panel', gorsel: 'arac-panel', ad: 'Güneş paneli', baslik: 'Teknede güneş paneli kaç watt olmalı?',
    kisa: 'Günlük tüketime, aya ve gölgeye göre panel gücü.',
    aciklama: 'Günlük Ah tüketiminizi ve tekneyi kullandığınız en az güneşli ayı seçin; gölge durumuna göre gereken güneş paneli gücünü watt olarak görün.',
    nasil: ['Günlük Ah, 12 ile çarpılıp watt saate çevrilir. Sonuç, o ayın günlük ışınımı ile tekne katsayısının çarpımına bölünür.', 'Işınım için Muğla ortalamaları kullanılır. Tekne katsayısı gölgesiz yerde 0,75, direk ve bumba gölgesi alan yelkenlide 0,5 alınır. Hesap yatık panel ve MPPT şarj cihazı içindir.'],
    sinir: 'Marmara ve Karadeniz\'de kışın üretim daha düşüktür. Aylık ortalama bulutlu günleri içerir; arka arkaya gelen kapalı günler için akü kapasitesinde pay bırakın. Panelin ölçüsünün teknenizdeki yere sığdığını kontrol edin.',
    yazi: 'teknede-gunes-paneli-kac-watt-olmali', hepsi: ['Bütün güneş panelleri', '/kategori/aku-gunes-enerjisi/gunes-paneli'],
  },
  {
    slug: 'kablo-kesiti', kat: ['tekne-elektrik/kablo'], urun: 'kablo', gorsel: 'arac-kablo', ad: 'Kablo kesiti', baslik: 'Teknede kaç mm² kablo kullanmalıyım?',
    kisa: 'Akıma ve mesafeye göre kablo kesiti ve sigorta üst sınırı.',
    aciklama: 'Cihazın çektiği amperi ve kablo mesafesini yazın; 12 V ve 24 V tekne tesisatı için kablo kesitini, gerilim kaybını ve sigorta üst sınırını görün.',
    nasil: ['İki ayrı koşula bakılır ve büyük olan alınır. Birincisi gerilim kaybıdır: 2 x mesafe x akım x 0,0175 ÷ kesit. Baştaki 2, akımın artı kablodan gidip eksiden dönmesindendir.', 'İkincisi kablonun ısınmadan taşıyabileceği akımdır. 70 °C yalıtımlı bakır kablo için temkinli değerler kullanılır, cihaz akımının üstünde yüzde 25 pay aranır. Hat makine dairesinden geçiyorsa sınır dörtte bir düşürülür.'],
    sinir: 'Sonuç planlama içindir. Cihazın kılavuzunda farklı bir kesit ya da sigorta yazıyorsa kılavuz geçerlidir. Sigorta akünün artı kutbuna yakın takılır. Emin değilseniz işi deniz elektrikçisine yaptırın.',
    yazi: 'trolling-motor-kablo-kesiti-ve-sigorta', hepsi: ['Tekne kabloları', '/kategori/tekne-elektrik/kablo'],
  },
]);
export const aracBul = (slug) => ARACLAR.find((a) => a.slug === slug) || null;
/** Kategori sayfasında gösterilecek araçlar: ana kategoride hepsi, alt kategoride yalnız o alt kategorinin aracı. */
export const aracKategori = (slug, sub = '') => ARACLAR.filter((a) => a.kat.some((k) => k === `${slug}/${sub}` || (!sub && k.startsWith(`${slug}/`))));
/** Blog yazısının konusundaki araç. */
export const aracYazi = (yazi) => ARACLAR.find((a) => a.yazi === yazi) || null;
