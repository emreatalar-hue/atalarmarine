# Dekamarine ürün bilgisi ve metni yazımı (atalarmarine.com)

Girdi: `node scripts/deka-yeni.mjs` çıktısı (`/tmp/deka-yeni/yeni.json`): ürün aileleri listesi. Aynı ailedeki ürünler aynı ürünün boy / renk / voltaj çeşitleridir. Çıktı `/tmp/deka-yeni/yazilan.json`, tek JSON nesnesi:

```
{"urun": {"<kod>": {"ad": "...", "marka": "...", "yer": "grup/alt", "ozellik": {"Çap": "10 mm"}}},
 "metin": {"<aile>": {"ozet": "...", "baslik": "...", "yer": "...", "soru": [["...?", "..."]]}},
 "atla": {"<kod>": "neden"}}
```

## Ürün
- `ad`: temiz Türkçe ürün adı, 15-110 karakter, başlık düzeni ("Trem Paslanmaz Çelik Koç Boynuzu, 152 mm"). TAMAMI BÜYÜK yazım düzelir; kısaltma açılır ("pasl.çelik" → "Paslanmaz Çelik", "P. ÇELİK"); yazım hatası düzelir ("Nouva Rade" → "Nuova Rade", "Romörk" → "Römork"). Ölçü, voltaj, renk, adet ve model kodu AYNEN korunur; sayı değiştirilmez, eklenmez. Ondalık virgül, binlik nokta, sayı ile birim arasında boşluk ("2,5 kg", "12 V"); inç işareti `"`. Aynı ailedeki ürünler adlarından ayırt edilebilir olmalı. Ayırt edilemiyorsa ada stok kodu eklenir.
- `marka`: resmî yazımla ("Victron Energy", "Marinetown", "Nuova Rade", "Clin Azur", "Kwing Metal"). "Markasız" ise boş dize. Marka ada, tanınan üretici markasıysa başa yazılır; markasız ya da genel ithalatçı adıysa (Marinetown, Quattro Marine, Seaworld, Kwing Metal, Sumar, TMC dahil) yalnız kaynağın adında geçiyorsa yazılır.
- `yer`: girdideki varsayılan yer doğruysa HİÇ YAZMA. Yanlışsa `/tmp/deka-yeni/yerler.txt`'ten doğru "grup/alt"ı yaz (ör. genel "Aksesuar" kategorisindeki ürün). Yedek parça, ait olduğu cihazın yanında durur.
- `ozellik`: kaynakta (ad ya da bilgi) kesin yazan değerler, en çok 8. Anahtar kısa ve tutarlı: Çap, Boy, En, Yükseklik, Ölçü, Malzeme, Renk, Voltaj, Güç, Akım, Ağırlık, Hacim, Debi, Bağlantı çapı, Paket içeriği, Uyum... Yazmayan değer yazılmaz, hesaplanmaz.
- `atla`: ne olduğu anlaşılamayan, tehlikeli biçimde çelişkili (ad ile bilgi farklı ürün) ya da fişek / işaret fişeği / basınçlı gaz tüpü gibi özel taşıma isteyen ürün. Gerekçe kısa. Ad ile bilgi arasında voltaj, güç, hacim, model ya da tekli/çiftli farkı varsa ürünü TAHMİNLE yazma, `atla`. Yalnız ikincil değer (ağırlık, dış ölçü) çelişiyorsa ürünü yaz, o değeri yazma.

## Metin (aile başına bir tane)
Metin ailedeki BÜTÜN çeşitler için doğru olmalı: çeşide göre değişen ölçü, voltaj, renk metne yazılmaz; gerekirse `{ad}` konur (ürün adı olur, en çok bir kez, cümle başında). Tek ürünlü ailede ölçü yazılabilir.
- `ozet`: tek cümle, 80-170 karakter. Ürünün ne olduğunu ve onu ayıran şeyi (malzeme, ölçü, güç) doğrudan söyler.
- `baslik`: metnin içeriğine özgü kısa başlık, 2-6 sözcük ("Güverteye nasıl bağlanır", "Hangi hortuma uyar"). Her ailede aynı kalıbı kullanma.
- `yer`: 2-4 cümle, 180-480 karakter. Ürün nereye, nasıl takılır ya da nasıl kullanılır, neyle uyumlu, neyi karşılamaz. Pahalı ve teknik üründe uzun, basit bağlantı elemanında kısa.
- `soru`: basit üründe 1, teknik üründe 2 soru-cevap. Alıcının gerçekten soracağı şey; cevap 1-3 cümle ve somut.

## Kurallar (hepsi zorunlu)
- **Uydurma yok:** kaynakta olmayan ölçü, güç, kapasite, sertifika, malzeme sınıfı, garanti, ülke, süre, uyumluluk yazılmaz. Kaynak kısaysa metin de kısa kalır; ürün türünün genel ve doğru bilgisi (ör. "tutya, asıl metali korumak için kendisi aşınır") sayı vermeden yazılabilir. Emin olmadığın genel bilgiyi yazma.
- **Kopya yok:** kaynağın cümlesi alınmaz, sözcük sırası değiştirilerek de yazılmaz.
- Şu yapı KULLANILMAZ (Peşinkaça'nındır): "teknede ne işe yarar" diye başlayan paragraf → özellik listesi → "seçerken dikkat" notu. "Seçerken" sözcüğü, "seçim yaparken", "dikkat edilmesi gereken" geçmez. Özellikler metne liste olarak dökülmez (tabloda durur).
- Fiyat, stok, kargo, kampanya, "en iyi", "kaliteli", "mükemmel", "ideal", "vazgeçilmez", "sayesinde" yığını yok. Dekamarine adı geçmez. Uzun tire (—) yok. HTML yok, düz metin.
- Güvenlik ilgilendiren üründe (can yeleği, yangın söndürücü, gaz, 220 V, yakıt, kimyasal) üretici kılavuzuna / yetkili kişiye kısa yönlendirme.
- Cümleler doğal Türkçe, "siz" dili, sade denizci anlatımı. Aileler arasında aynı cümleyi tekrar etme; benzer ürünlerde açıyı değiştir.

## Bitirmeden
`node scripts/deka-ekle.mjs /tmp/deka-yeni` çalıştır (yalnız denetler); HATA kalmayana kadar düzelt. `--yaz` ile veri dosyalarına ekler. JSON'u elle yaz (Write ile), metin üreten kalıp betiği kullanma.

## Marka yazımı (hepsi aynı olsun)
Trem, Sea World, Marinetown, Quattro Marine, Nuova Rade, Sumar, Victron Energy, Yachticon, Kwing Metal, TMC, Scanstrut, Taylor Made, Sea Hawk, MSI, Clin Azur, Shurhold, Torqeedo, Planus, Manship, Scout, Kord İplik, Maxwell, Polyform, Aqua Signal, Oceanair, Fusion, Airhead, Springfield, PSS Shaft Seal, Gimex, Wallas, Blue Marine, Lumishore, Golight, Glomex, E&W Products, Hubbell, Sportsstuff, Autosol, i2Systems, Caframo, Spurs, Balmar, Secumar, Glydus, Nexus, Sigmar Marine, MagicEzy, Yphos, Navisafe, Propspeed, Mavi Mare, Aquacote, Florescence, Riviera, Drypak, Condor, Dickinson, Rylard, Hero, Hahn Gasfedern, Cool Concept, Norcold, Barka, Fireboy, Beschlage, Bada, Buell, Hoosen, Tellarini, Seashield Marine, Force, DrSails, Marinetech, Tef-Gel, Scoprega, Techimpex, TH Marine, Blue Airco, RoyPow, Li-Core, Marisonia, Dynawatt, Gobius, Seacurity, Wiworld, King & King, Mermaid, Coast, Teak Wonder, Absorber, Bumetsan, Aeson Power, CAN, Silva, Cukote. "TAIZHOU SHIYUAN", "MARINE INDUSTRIES", "VINK CHEMICALS", "Markasız" → ürünün adında/bilgisinde geçen gerçek marka (ör. Grotamar), yoksa boş.
Marka kaynakta yanlış girilmiş olabilir: ad ve bilgi açıkça başka marka diyorsa onu yaz.

## İlk kontrollerde çıkan hatalar (hepsi zorunlu kural)
- Müşteriye görünen metinde "kaynakta yazmıyor", "ürün bilgisinde yok", "elimizdeki", "aile", "bu gruptaki" gibi iç dil yok. Bilinmeyen şeyi soru yapma ya da "sipariş öncesinde bize sorun" de; aynı cevapta iki kez "bize sorun" deme.
- "{ad} için / ile" kalıbını cümle ortasında kullanma.
- Montaj şeklini (yuva mı delik mi) tahmin etme; kaynak ne diyorsa o.
- "23W/25V" gibi yazımlarda watt ile voltu karıştırma, emin değilsen atla. Ad ile bilgi hacim/ölçü/güçte çelişiyorsa atla.
- "kavaleta", "lomboz", "boiler", "usturmaça", "LED", "BTU". Birimler L, g, kg, L/dk, m/dk; "%42" bitişik; "10 x 20 cm"; "Force Tipi Çıpa". Binlik nokta aralıkta da: 900-1.900 W. 1 US galon = 3,785 L.
- Boya, kimyasal, gaz, güvenlik ve elektrik bilgisinde kaynağın dışına çıkma.
- "eviye" (evye değil), "kâse", "kâğıt", "hâl". Birimi belirsiz pompa kapasitesini ("13,2 L") hacim gibi yazma.
- FOTOĞRAF: her ailenin ilk fotoğrafına bak (çıktıdaki "foto" adresleri; toplu indirip /tmp altında kontak sayfası yap). Ürün fotoğraftakiyle aynı değilse (yanlış ürün, yanlış renk, başka mağaza filigranı) atla ya da raporda yaz; montaj anlatımı fotoğrafla çelişmesin. "bira/kokteyl bardağı" gibi alkol sözü kullanma.
- Metreyle satılan ürün (bobin halat, zincir, kablo, hortum; adda boy yazmaz, tedarikçi stoku yüzlercedir): özelliğe `"Satış birimi": "1 metre"` yaz, `yer` metninin başına şu iki cümleyi aynen koy: "Fiyat 1 metre içindir; almak istediğiniz uzunluğu metre olarak adet kutusuna yazın. Sepete en çok 200 metre, stok daha azsa stoktaki kadarı eklenir." Emin değilsen `atla`.
