# atalarmarine.com — site kuralları (Emre'nin kararları, 2026-12-24)

Türkçe denizcilik mağazası. Next.js 15 (App Router) + PostgreSQL. Altyapı pesinkaca.com'dan alınmış ayrı bir kopyadır; veritabanı, anahtar ve marka ayrıdır.
Site adı **Atalar Marine**. "peşin kaça", "pesinkaca", "Zentra", tarım/bilgisayar/otomotiv sözleri hiçbir yerde görünmez.

## Tasarım
- Ana tasarım **Koy Günlüğü** (`tasarim/koy-gunlugu.html`, ekran görüntüsü alınıp izlenir). Tüm sayfalar bu dilden türer.
- Logo `public/marka/logo.svg` (Righteous yazı tipi; "ATALAR" lacivert #0B2545, "MARINE" turuncu #E07A3F, üç nokta). Tüm site logoya ve yazı karakterine uyumlu olur: başlıklar Righteous, gövde okunaklı bir sans; lacivert + turuncu + açık mavi/beyaz.
- Kategori ve ürün sayfası düzeni: `tasarim/AGRIEURO-DUZENI.md` (agrieuro.com düzeni; metin, görsel ve marka alınmaz). Bu düzen Emre'nin isteğidir, sadeleştirilmez.
- Küçük kategori görselleri tek settir (`lib/kategori-gorsel.js`, public/ana/set-*): yeni kategoriye aynı dilde görsel üretilir.
- Kapak afişleri (`app/page.js` HERO, `lib/home.js` HERO_SKUS, `public/ana/afis-*`): Deniz günü, Navbow, Ultralite 290, Vapor, Kürek sörfü, Spirit 2, Buzdolabı, Balık bulucu, Suex, Ringo, Mako, Mangal, Irgat, Pusula. Ürün yazının önünde durur (arka plan + `-on` katmanı, 2880 x 1800). **Afiş fotoğrafı (Emre'nin kararı, 2026-12-25):** her zaman bulunabilen en iyi, en yüksek çözünürlüklü fotoğraf kullanılır (önce üretici basın / ürün sayfası, sonra tedarikçi); ürün kaynakta afişte göründüğü boydan büyük olmalı; daha büyüğü hiçbir yerde yoksa Real-ESRGAN ile netleştirilir ve Emre'ye bildirilir. Dosyalar 960, 1920 ve 2880 px üretilir; kaynak ve boyut `tasarim/fotograf-kaynaklari.md`'ye yazılır.
- **Stokta kalmayan afiş (Emre'nin kararı, 2026-12-29):** "bu bannerdaki ürün veya ürünler stok dışı olursa hemen yerlerine yenisini yap, en çok ziyaretçi alınanlardan." Ürünü satışta olmayan afiş ana sayfadan kendiliğinden kalkar (`lib/home.js` `visibleHero`); günlük görev aynı gün yerine en çok bakılan, stoktaki ve afişi olmayan üründen yeni afiş yapar, iki kontrol ajanının ONAY'ıyla sorulmadan yayınlar. Yerine yenisi yapılan afişin HERO ve HERO_SKUS satırı `tasarim/afis-yedek.md`'ye taşınır, görselleri silinmez; ürün stoğa dönerse bir sonraki boşlukta hazır afiş olarak kullanılabilir. Durum ve aday listesi: `/api/kapak` (görüntülenme sayısı verilmez). Sayaç: `lib/sayac.js`, `product_views`; yalnız ürün + gün toplamı, kişisel veri yok.
- Altbilgi (`components/SiteFooter.js`): lacivert zemin, üstte turuncu çizgi, beyaz yazılı logo (`logo-koyu-zemin.svg`), simgeli iletişim; adres `addressLines` ile düzgün satırlara bölünür.
- **Marka logoları (Emre'nin isteği, 2026-12-30):** bütün markaların logosu `public/ana/marka/`, hepsi `/markalar` sayfasında. Yeni gelen markanın logosu `node scripts/marka-logo.mjs --indir` ile eklenir; kaynaklar `tasarim/marka-logolari.md`. Gerçek logo bulunamazsa yazıyla kalır, uydurulmaz.
- Çerez şeridi çok küçük kalır (masaüstü ≤ 48 px).
- 320–1920 px'te taşma, üst üste binme, okunmayan yazı olmaz. Dokunma hedefi ≥ 44 px, metin kontrastı ≥ 4,5. Gövde ≥ 16 px, yardımcı metin ≥ 14 px.

## Fiyat, stok, kaynak
- Yalnız TL gösterilir, KDV dahil. Marintek: döviz fiyatı × 1,20 × TCMB efektif satış; indirim yok. **Yuvarlama (Emre'nin kararı, 2026-12-25): bütün ürünlerde** (`roundRetail`) yukarı: 10.000 TL ve üzeri → …995; 500 TL üstü ile 10.000 TL arası → …95; 500 TL ve altı → tam lira (…95 kuralı 5 TL'lik parçayı 95 TL yapardı). Kuruşlu satış fiyatı olmaz. Sublue, Suex, Asiwo, ePropulsion: fiyat, stok ve gösterilen kod magaza.atalarmakina.com'dan (`lib/magaza-kod.js`, `lib/sync/magaza.js`); orada karşılığı olmayanlar ve Highfield sualtiscooter.com'dan. Yalnız mağazada olan ePropulsion X12, X20, X40 `lib/sync/magaza-ek.js`'ten eklenir; batarya, gaz kolu ve ekranın ayrı olduğu her zaman yazılır.
- Sublue ürün sayfaları sublue.com.tr'ye, ePropulsion ürün sayfaları epropulsionmotor.com'a "ayrıntılı bilgi" bağlantısı verir (`lib/marka-bilgi.js`).
- Soleron, Lexron, Pantec, EVE, Chisage, Deye (Emre'nin kararı, 2026-12-25): fiyat (KDV dahil TL) ve stok batiteknoloji.com Google Merchant listesinden (`lib/sync/bati.js`), aynı yuvarlama kuralıyla; kategori "Akü ve Güneş Enerjisi" (`aku-gunes-enerjisi`). Ad ve alt kategori `data/bati-urun.json`, teknik değer `data/ozellik/bati.json`, özgün metin `data/urun-metin/bati.json`, temiz fotoğraf `public/bati-foto/` (yazı ve başka firma logosu olan kart kullanılmaz). Metni yazılmamış yeni ürün siteye eklenmez, eşitleme günlüğünde bildirilir; günlük görev metnini, değerlerini ve fotoğrafını hazırlar, iki kontrol ajanının ONAY'ıyla ekler. "bekle" yazılı ürün Emre'ye sorulmadan açılmaz.
- **dekamarine.com (Emre'nin kararları, 2026-12-30; `lib/sync/deka.js`):** tüm ürünler; fiyat Dekamarine'in TL fiyatı + KDV, indirim yok, `roundRetail` ile yukarı; stok oradan. Liste her gün 19.20'de okunur (`DEKA_SCHEDULE`; Peşinkaça'nın Dekamarine saatinden farklı kalır), istekler arası en az 3 sn, robots.txt yasaklarına uyulur; yarım liste hiçbir şey yazmaz, 3 gün geçerli liste yoksa ürünler satışa kapanır. Marintek'te aynı kodla olan ürün Marintek'ten kalır, ikinci kez eklenmez (iki tedarikçi aynı kod düzenini kullanır). Ürün bilgisi `data/deka-urun.json`, metin `data/urun-metin/deka/` (aile başına). Metin yapısı: tek cümle özet, yeri ve uyumu, soru-cevap; Peşinkaça'daki "teknede ne işe yarar → özellik listesi → seçerken dikkat" düzeni ve "Seçerken" / "Nasıl seçilir" bölümü bu ürünlerde kullanılmaz. Tedarikçi metni kopyalanmaz. Metni ya da fotoğrafı olmayan yeni ürün eklenmez, günlükte sayılır. Yeni ürünler günlük görevle eklenir: `node scripts/deka-yeni.mjs` (bulur, okur), `tasarim/DEKA-YAZIM.md` (yazım), `node scripts/deka-ekle.mjs` (denetler, `--yaz` ile ekler); bekletilenler gerekçesiyle `data/deka-bekle.json`. Kapatmak için `DEKA=0`.
- **Metre ve kg ile satılan ürünler (Emre'nin kararı, 2026-12-31 ve 2027-01-01):** halat, zincir, kablo ve hortumda özellik "Satış birimi: 1 metre" (Marintek'in "/ Kg" yazdığı galvaniz zincirde "1 kg"); fiyatın yanında "1 metre fiyatı" / "1 kg fiyatı" yazar; sepette en çok 200, Dekamarine stoku daha azsa stok kadar (`lib/unit.js`, `products.meta.maxQty`); diğer ürünlerde ürün başına 10. Marintek birimleri `data/marintek-birim.json`'dadır (`scripts/marintek-birim.py` okur). Dekamarine galvaniz zincirleri (0272008, 0272012, 0272014, 0271016, 0271510) satış birimi ana kaynakta yazmadığı için satışta değildir (`data/deka-bekle.json`). Can salı ve yangın söndürücü satışta kalır.
- **Ağır zincir kargosu (Emre'nin kararı, 2027-01-01):** sepetteki zincirlerin toplamı 30 kg'ı aşarsa kargo teklifle verilir: sepet WhatsApp / telefona yönlendirir, sunucu sipariş açmaz (`lib/zincir.js`). 30 kg'a kadar normal kargo kuralı geçerlidir. Sözleşme ve e-postalarda miktar birimiyle yazar ("45 metre", "2 adet").
- Dıştan takma motorlar (Honda, Yamaha, Tohatsu, Parsun, Suzuki) fiyatsızdır: "Fiyat teklifi al" + WhatsApp + telefon.
- Fiyat ve stok her gün 15.30'da (İstanbul) denetlenir.
- Kargo kuralı: birim fiyatı 1.500 TL ve üzeri ürünlerde ücretsiz; altında ürün başına 300 TL (lib/shipping.js; metinde sayılar oradan okunur).

- **Fotoğraf düzeltmesi** (`data/foto-duzelt.json`, `public/urun-foto/`): yanlış renkli, açılmayan ya da filigranlı ürün fotoğrafı burada değiştirilir, çıkarılır ya da sıralanır; eşitleme uygular. ePropulsion çantasındaki ERKE marine logosu doğrudur, kalır.
- **Teknik değer (Emre'nin kararı, 2026-12-26):** adı ile özellik listesi çelişen Marintek ürünlerinde (`data/birebir.json`) marintek.store açıklaması birebir gösterilir, yorum eklenmez. Cümle içindeki ölçü, volt ve watt tabloya alınır (`lib/sync/olcu.js`). Kesin yazım hataları `lib/sync/yazim.js`'tedir; emin olunmayan değişmez. Kural değişince `METIN_SURUM` (`lib/sync/marintek-apply.js`) artırılır. Zincir ürünleri ve "Seçerken" öğütleri Emre istemeden değiştirilmez.

## Ödeme
- Kredi kartı (sanal POS firması seçilebilir; anahtarlar yalnız sunucu ortamında) ve havale / EFT. Kart bilgisi sitemize girilmez, saklanmaz.

## Arama motoru (SEO; Emre'nin kararı, 2026-12-29: "Başlık: Atalar Marine olacak")
- Site adı her yerde **Atalar Marine** (`lib/brand.js`): ana sayfa başlığı ve H1 bu adla başlar, WebSite / mağaza verisinde `name` budur, alternatif adlara alan adı yazılmaz. Meta metinlerde "atalarmarine.com" yerine ad kullanılır.
- Ürün başlığı "{ad} fiyatı | Atalar Marine" (65 karaktere sığan biçim, `lib/seo.js` `productTitle`); fiyat rakamı başlığa yazılmaz, fiyat her gün değişir.

## İçerik
- Tüm açıklamalar özgündür; tedarikçi metni kopyalanmaz. Kaynakta olmayan ölçü, güç, sertifika, garanti süresi uydurulmaz. Kategori metinlerinde karşılaştırma öne çıkar.
- Uydurma yorum, puan, satış adedi, geri sayım ya da "son 3 ürün" baskısı yoktur.
- Türkçe yazım: binlik nokta, ondalık virgül, sayı ile birim arasında boşluk. Uzun tire (—) kullanılmaz.

## Yapay zekâ asistanı (Emre'nin isteği, 2026-12-28)
- Peşinkaça'daki asistanın aynısıdır (`lib/asistan-*.js`, `components/Asistan*.js`, `app/api/asistan/[action]`, `/admin/asistan`). **Özel adı yoktur:** düğmede "Asistan", pencerede "Yapay zekâ asistanı" yazar; insan olduğunu söylemez.
- Yalnız `ASISTAN=1` ve `ASISTAN_API_KEY` tanımlıysa açıktır; kapalıyken düğme, uçlar, KVKK ve çerez metnindeki bölümler yoktur. `ANTHROPIC_API_KEY` asistan için kullanılmaz (o anahtar otomatik ürün metni yazımını açar).
- Ürün, fiyat ve stok yalnız katalog araçlarından; mağaza kuralları kod içindeki tek kaynaktan (`lib/shipping.js`, `lib/legal-docs.js`, `lib/pay-text.js`). Kart yalnız sanal POS tanımlıysa söylenir.
- Anonim mod: kişisel bilgi istenmez, modele giden metinde gizlenir; dönüş isteyen destek formunu doldurur, form yapay zekâya gitmez. Yazışmalar şifreli, 90 gün. Günlük harcama tavanı 5 USD (`ASISTAN_GUNLUK_LIMIT_USD`).

- **WhatsApp mesajı (Emre'nin kararı, 2026-12-31):** bütün WhatsApp düğmeleri "Merhaba Atalar Marine ekibi! … hakkında bilgi alabilir miyim?" metniyle açılır (`lib/contact.js` `waAsk`); ürün sayfasında ürünün adı ve kodu gelir. Havale bildirimi ve asistandan aktarma aynı selamla başlar.

## Yönetim "Genel bakış" (Emre'nin isteği, 2027-01-01: "Her sitenin içinde ayrı olsun")
- `/admin/genel-bakis` (`lib/genel-bakis.js`, `components/GenelBakis.js`, `test/genel-bakis.test.mjs`): yalnız bu sitenin veritabanı; başka siteye istek, ortak panel ya da belirteç yok (Peşinkaça'nın kendi sayfası ayrıdır). Yönetici oturumu şart (`requireAdminPage`, veriden önce); menüde "Genel bakış", `/admin` özetinin başında "Bugün" kutusu + bağlantı.
- Ciro ve sipariş sayısı (bugün / bu hafta pazartesiden / bu ay, İstanbul): `orders.total` (KDV ve kargo dahil, kupon düşülmüş); İptal edildi ve kartla ödemesi tamamlanmamış siparişler sayılmaz, ödemesi gelmemiş havale siparişleri sayılır; "tahsil edilen" `payment_status` odendi / fazla-odeme. Yapılacak işler: havale bekleyen (`odeme-bekleniyor` + havale, dekontlu sayısı), kargoya verilecek (`odeme-alindi`), son 30 günde iptal (ödenmeden kendiliğinden iptal olan kart siparişleri hariç). Son 30 günün en çok satan 10 ürünü ve satılıp stokta olmayanlar, eşitleme (son tur, son başarılı, `UYARI`/`HATA` satırı, okunamayan kaynak, marintek / dekamarine taramaları), asistan (bugün başlayan konuşma, harcama), 30 günlük ciro çubuğu (satır içi SVG).
- Kişisel veri yok: müşteri bilgisi, sipariş numarası, görüşme no gösterilmez; yalnız sayılar ve ürün adları.

## Blog
- Her gün 3 yazı, 3 farklı kategoriden (`tasarim/BLOG-BICIMI.md`, `data/blog/`). Tarihi gelen yazı kendiliğinden görünür. Ürün / kategori adı geçince bağlantı verilir. Özgün içerik; kontrol ajanı onayı olmadan eklenmez.

## Çalışma
- Her değişiklik bağımsız kontrol ajanından geçer; yayın yalnız onaydan sonra. Yayın dalı `main`; geliştirme dalı `magaza`.
- **İçerik ve ekran kontrolü (`icerik-ekran`), zorunlu:** ziyaretçiye görünen her değişiklikte `kontrol` ajanından ayrı, taze bir ajan daha çalışır: yazım, doğruluk, tutarlılık ve 320-1920 px görünüm. Yayın için iki ajanın da ONAY'ı gerekir.
- Küçük düzeltme yetkisi (Emre'nin kararı, 2026-12-24): yazım hatası, kırık bağlantı ve görünüm hatası (taşma, üst üste binme, okunmayan yazı) düzeltmeleri, `kontrol` ve `icerik-ekran` ajanlarının ikisi de ONAY verirse Emre'ye sorulmadan yayınlanır ve raporda bildirilir. Şunlar bu yetkinin dışındadır, her zaman Emre'ye sorulur: fiyat, stok mantığı, ödeme, kargo, yasal metin, içerik/ürün/sayfa silme, güvenlik ayarı, üyelik ve erişim kuralları, yeni özellik, tasarım değişikliği. Emin olunamayan her şey sorulur.
- Ortam: `. ./.env` (yerel). `npm test`, `npm run build`. Bellek toplamı 1024 MB'yi aşmaz.
