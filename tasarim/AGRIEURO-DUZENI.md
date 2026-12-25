# Kategori ve ürün sayfası düzeni (Emre'nin kararı, 2026-12-24: "böyle olacaktı")

Referans: agrieuro.com kategori ve ürün sayfası. Ekran görüntüleri depo dışında: `/home/claude/ref/kat1366.png`, `urun1366.png` (tam sayfa), `k1.png`, `u1.png`, `u2.png`, `u3.png` (parçalar), `kat390.png`, `urun390.png` (mobil).
Bölümler, sıraları, sütunları ve bilgi yoğunluğu referansla aynı olur; bakan kişi benzerliği hemen görür. Renk, yazı, logo, metin, simge ve fotoğraf BİZİMDİR (Righteous başlık, lacivert #0B2545, turuncu #E07A3F, açık mavi / beyaz). AgriEuro'nun metni, simgesi, görseli, "satış adedi", kupon, üstü çizili uydurma fiyat ve uydurma puan ALINMAZ.

## Kategori sayfası (sıra)
1. Sol dar sütun: aynı bölümün (departman) kategorileri, küçük görselli liste. Sağda: konum satırı, H1, kalın tek satır ("N ürün stokta, …"), 2–3 satır giriş.
2. Alt kategori kartları yan yana: görsel, sağ üstte adet rozeti, ad, kısa metin, "Devamını oku".
3. Marka şeridi (o kategorideki markalar; logosu olan logoyla, olmayan yazıyla), marka süzgecine bağlı.
4. İki sütun: solda süzgeç kutuları (alt kategori küçük kutucukları görsel + adetle, fiyat, marka onay kutuları + adet, stok durumu + adet, kategoriye uygun 2–4 özellik süzgeci + adet); sağda üstte seçili süzgeçler + "Temizle", altında "N ürün bulundu", sıralama düğmeleri yan yana (Önerilen, Fiyat artan, Fiyat azalan, Ada göre) ve liste / ızgara görünüm seçimi.
5. Ürün LİSTE satırı (varsayılan): solda büyük fotoğraf; ortada marka, ürün adı, açık zeminli kutuda iki sütun simgeli teknik özellikler (en çok 12; olmayan özellik yazılmaz); sağ sütunda stok, tahmini kargo, fiyat, "KDV dahil", altta "Sepete ekle" ve "Karşılaştırmaya ekle" (fiyatsız motorda "Fiyat teklifi al").
6. Sayfalama. Altında rehber: içindekiler kutusu, karşılaştırma tabloları, görselli bölümler, en iyi / çok bakılan ürünlere bağlantılar, SSS.
7. Mobilde: başlık, alt kategoriler yatay kaydırma, "Süzgeç" ve "Sırala" düğmeleri yapışık çubuk, ürün kartı tam genişlik ve özellik kutusu 2 sütun.

## Ürün sayfası (sıra)
1. Konum satırı. Üstte iki kutu: solda ürün adı (H1) + (varsa gerçek) yorum özeti + soru-cevap bağlantısı; sağda ürün kodu, marka (logosu varsa) ve marka sayfası bağlantısı, garanti notu.
2. Solda galeri: dikey küçük resim sütunu (adet yazan ilk kutu), büyük fotoğraf. Sağda satın alma kutusu: yeşil/lacivert onay satırları (Stokta, kargo, 14 gün cayma), fiyat, adet, büyük "Sepete ekle", ödeme yöntemleri, WhatsApp/telefon.
3. Simgeli hızlı özellik ızgarası (2 sütun). Altında "Karşılaştırmaya ekle" ve "Yazdır / PDF".
4. Gruplanmış teknik tablolar: iki sütun, koyu başlıklı gruplar (Genel, Motor / Güç, Boyut ve ağırlık, Elektrik, Malzeme…); yalnız veride olanlar. Sağ dar sütunda hizmet kutuları (kargo, iade, garanti, destek).
5. "Birlikte alınabilecekler": aynı ürünün aksesuarları (batarya, çanta, şarj vb. yalnız gerçekten uyumlu olanlar; yoksa bölüm yok), tek tek sepete eklenir.
6. "Şu an baktığınız" + benzer ürün kartları yan yana, "Karşılaştırmayı göster" ile açılan tablo.
7. Renkli bantlı "Açıklama": bölümler solda metin, sağda o ürünün fotoğrafı; uzun ise "Tüm ayrıntıları göster".
8. Koyu bantlı "Yorumlar" ve "Soru ve cevap": masaüstünde (≥ 1000 px) yan yana, eşit yükseklikte; dar ekranda alt alta (Emre'nin isteği, 2026-12-25). Yorum yoksa dürüst boş durum.

## Değişmez kurallar
CLAUDE.md geçerlidir: 320–1920 px taşma yok, dokunma ≥ 44 px, metin ≥ 16 / yardımcı ≥ 14 px, kontrast ≥ 4,5, uydurma veri yok, tek h1, mevcut adresler, JSON-LD, KVKK ve sepet/teklif işlevleri korunur. JS kapalıyken süzgeç ve sıralama form/bağlantı ile çalışır. Sayfa HTML'i gereksiz büyümez (liste sayfası sıkıştırılmamış ≤ 700 KB).
