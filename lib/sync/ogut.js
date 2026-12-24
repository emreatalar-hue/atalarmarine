// "Seçerken" öğüdü (saf): cümle ürünün türüne göre seçilir, alt gruba göre değil. Bir alt grupta ana ürün, aksesuar ve bakım ürünü yan yana
// durur; konusu tutmayan öğüt yanlış yönlendirir (tik yağına "bol suyla durulayın", hava hortumuna "akü şalterini kapatın" gibi).
// Sıra: 1) YOLLAR (tür → öğüt anahtarı; ilk tutan kazanır), 2) ürünün türü alt grubun türüyle aynıysa alt grubun kendi cümleleri,
// 3) tarafsız cümleler ("genel"). Cümleler data/alt-secim.json'dadır; "tip/…" anahtarları türlere aittir.
import SECIM from '../../data/alt-secim.json' with { type: 'json' };

export const sade = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// [öğüt anahtarı, tür kalıbı, (isteğe bağlı) grup/alt grup kalıbı]. Kalıp "başlık | tür" metninde aranır: "$" ile biten kalıp türün son sözcüğüne bakar.
const YOLLAR = [
  // Alt grubun kendi cümleleri birden çok konuya değinen yerlerde türün kendi öğüdü önce gelir
  ['tip/zincir-isaret', /isaretleme kiti$/], ['tip/egzoz-cikisi', /egzoz cikisi$/], ['tekne-guverte/mentese', /mentesesi$/], ['tekne-motor-aksami/motor-braketi', /motor braketi$/], ['tip/sigorta-paneli', /sigorta paneli$/], ['tip/sigorta-blogu', /sigorta (?:blogu|yuvasi)|sigorta blogu/], ['tip/sigorta', /sigorta$|sigorta \d/],
  ['tip/kurek', /kurek$|kuregi$|kurek tip/, /^(?!.*(?:sorfu|huni))/], ['tip/iskarmoz', /iskarmoz|kurek yuva/], ['tip/koc-boynuzu', /koc boynuzu$/], ['tip/kurtagzi', /kurtagzi$/], ['tip/tente-parcasi', /tente (?:parcasi|ayagi|soketi)$|kose baglanti|motafyon|gergi aparati$|baglanti parcasi$/, /tente/], ['tip/tente-rayi', /ray(?:i| sistemi| kit)$/, /tente/], ['tip/cirt-band', /cirt ban[dt]/], ['tip/mapa-tente', /kayis mapasi$/],
  ['tip/irgat-kumanda', /salteri$|butonu$|solenoid|unitesi$|kumanda paneli$/, /irgat-ekipmani/], ['tip/bot-valfi', /valf|adaptor kit/, /^sisme-bot/], ['tip/boiler-parca', /rezistans|termostat$|valf kiti$/, /boiler/], ['tip/vida-kapagi', /vida kapagi/], ['tip/zincir-kilidi', /mandar kilidi$/], ['tip/guc-cihazi', /konvertor|izolator$|regulatoru$|kontrol cihazi$|belt power/, /sarj-ekipmani/],
  ['tip/anten', /\btv anteni|am\/fm anteni|ais anteni/], ['tip/boya-fircasi', /firca$|badger/, /firca-rulo/], ['tip/sap', /sapi$/, /firca-rulo/], ['tip/rulo', /./, /firca-rulo/], ['tekne-elektrik/kontak-anahtari', /kontak anahtari/], ['tip/aku-salteri', /aku salteri/], ['tip/silecek-kumanda', /(?:kontrol|silecek) anahtari$|kontrol paneli$/, /silecek/], ['tip/isik-anahtari', /ledli anahtar|led halkali/, /sigorta-panel/],
  ['tekne-tatli-su/pompa', /\| pompa$|bronz su pompasi/, /tatli-su\/pompa/], ['tekne-sintine/elektrikli-sintine-pompasi', /\| pompa$/, /elektrikli-sintine/], ['tekne-kabin/stoper', /stoper/, /kabin\/stoper/], ['tekne-sintine/sintine-flatoru', /flator$/], ['tekne-sintine/sintine-pompasi-anahtari', /sintine pompasi anahtari$/], ['tekne-sintine/diger', /sintine suzgeci$/], ['tekne-guverte/kaymaz-malzeme', /grip ped|\| bant$/, /kaymaz-malzeme/], ['deniz-motoru/trolling', /./, /deniz-motoru\/trolling/],
  ['tekne-pis-su/guverte-cikis-agzi', /su (?:cikis )?agzi$/], ['tekne-pis-su/koku-filtresi', /\| filtre$/, /koku-filtresi/], ['tekne-pis-su/vana', /vana$/, /pis-su/], ['tekne-navigasyon/navigasyon-ekipmani', /pergel|gonye|iletki|cetveli/, /navigasyon-ekipmani/], ['tekne-navigasyon/pusula', /mini pusula/], ['tekne-su-sporu/su-kayagi', /slalom kayagi$/], ['tekne-su-sporu/yuzme-dalis-malzemesi', /maske/],
  ['tekne-yelken/stoper-ve-kilit', /./, /stoper-ve-kilit/], ['tekne-balikcilik/yumusak-yem', /./, /yumusak-yem(?!.*agirlik)/], ['tekne-yelken/liftin-ve-kilifi', /liftin/, /yelken/], ['tekne-yelken/makara', /makarasi?$|makaralari$/, /^(?!.*(?:rihtim|balikcilik|sportif|romork)).*yelken\/makara/],
  // Kitap
  ['tekne-kitap/ingilizce', /./, /^tekne-kitap\/ingilizce/], ['tekne-kitap/turkce', /./, /^tekne-kitap\/turkce/],
  // Şişme bot ekipmanı
  ['tip/tente', /tente$/, /^sisme-bot/], ['tur/bot-tamir', /tamir kiti$|yapistirici|adegrip|kumasi$/, /^sisme-bot/], ['tip/kutu', /montaj dolabi$/, /^sisme-bot/],
  ['tur/bot-pompa', /pompasi$|valf|manometre/, /^sisme-bot/], ['tekne-elektrik/sarj-ekipmani-invertor', /sarj cihazi$/], ['tip/tekne-gideri', /su gideri$|su gideri seti$/],
  // Balıkçılık
  ['tip/olta-stoperi', /stoperi?$|stopper/, /^tekne-balikcilik/], ['tekne-balikcilik/igne', /igne$/], ['tip/yem', /yem$|yemi$|zoka|yem yedegi$|sahte balik|kurt$|bocek$|worm$|deep bomb|natural tuy/, /^tekne-balikcilik/],
  ['tip/outrigger-parca', /./, /balikcilik\/outrigger/], ['tip/cannon-parca', /priz$|adaptor|montaj|line release|flash|tel$|tambur$|kilit$|kilidi$|kablosu$|retriever|terminator|ray sistemi$|plakasi$|gonderici$|kilifi$|kamis yuvasi$|kelepcesi$/, /cannon-downrigger/],
  ['tekne-balikcilik/cannon-downrigger', /troll|optimum|magnum|turnuva/, /cannon-downrigger/], ['tip/livar-parca', /./, /livar-ve-livar(?!.*livar pompasi$)/],
  ['tip/avci-canta', /(?:yem|tasima) cantasi$|takim kutusu$/], ['tip/balikci-donanim', /mucadele kemeri$|balikci yelegi$|bel askisi$/], ['tekne-giyim/cizme', /cizme$/], ['tekne-guverte/kakic', /kakic$/],
  ['tip/kepce', /kepce$|livar sepeti/], ['tip/el-feneri', /el feneri$|bas feneri$|yaka feneri$|dip lambasi$|kalamar lambasi$/], ['tip/kaldirac-sandalye', /sandalyesi$/], ['tekne-boya-bakim/kova', /kova$|kovasi$/],
  ['tip/buji-anahtari', /makasi?$|anahtari$|alet seti$|tornavida seti$|pense|basma aleti$|basma aparati$|sikma aparati$|siyirici$|impeller cektirmesi/, /balikcilik|guverte\/(?:paslanmaz|diger|tente|dolum)|devre-elemanlari|hediyelik\/el|tatli-su\/impeller|motor-aksami\/buji|yakit-sistemi\/filtre|baglanti-ve-montaj|sisme-bot/],
  ['tekne-balikcilik/firdondu', /firdondu|snap$/, /^tekne-balikcilik/], ['tekne-balikcilik/misina', /misina$/], ['tekne-balikcilik/kamis', /kamisi?$/], ['tekne-balikcilik/kamis-yuvasi', /kamis yuvasi$/],
  ['tekne-balikcilik/kasik', /kasik$/], ['tekne-balikcilik/makineler', /makine$/, /balikcilik/], ['tip/tutucu', /kamis ayagi$|tutucu seti$/], ['tekne-balikcilik/balik-bulucu', /balik bulucu$|piranhamax/],
  ['tip/balik-iplik', /baglama ipi$|celik tel$|yem agirlik|agirlik$|yem boncugu|silikon tup|cingiragi|zili$|fosforlu cubuk|trolling tahtasi$|takim makarasi$|fish seeker|klemens$|ip$/, /^tekne-balikcilik/],
  // Humminbird ve elektronik
  ['tekne-elektronik/humminbird-balik-bulucu', /helix 7|apex|xplore/, /humminbird|balik-bulucu/], ['tip/kilif', /kilif$/, /humminbird/], ['tip/hb-aksesuar', /./, /humminbird-balik|balikcilik\/balik-bulucu/],
  ['tekne-elektrik/fis-ve-priz', /fis.*priz/, /minn-kota-aksesuar/], ['tip/minnkota-parca', /./, /minn-kota-aksesuar/],
  ['tekne-elektronik/hoparlor', /\| hoparlor$/], ['tip/telsiz-hoparlor', /telsiz hoparloru$/], ['tip/muzik-parca', /./, /radyo-muzik-calar(?!.*muzik calar$)/], ['tekne-elektronik/kamera', /kamerasi$/],
  ['tip/cihaz-direk', /pod$|powertower|platform|braketi$|direg?i$|taban destegi$/, /elektronik\/anten/], ['tekne-elektronik/anten', /anteni$|anten kiti$/], ['tip/kablo-gecisi', /kablo cikis|kablo gecis|gleni/], ['tip/veri-kablosu', /./, /nmea-2000|elektronik\/anten/],
  ['tip/anemometre', /anemometre$|higrometre|klinometre|cizelge$|iskandili/], ['tekne-guvenlik/acil-durum-ekipmanlari', /sar-tx1/], ['tip/baz', /./, /elektronik\/(?:radar|gps)/],
  // Pervane, ırgat
  ['tekne-motor-aksami/tutya', /tutya|anodu$/], ['tip/veri-kablosu', /baglanti kablosu$|cikis kablosu$|uzatma kablosu$|aktarim kablosu$|sinyal kablosu$|sarj kablosu$/], ['tip/panel', /kontrol paneli$|kumanda paneli$|manevra paneli$|yonetim paneli$|el unitesi$/, /^(?!.*silecek)/],
  ['tip/genel-kontrol', /zamanlama/], ['tekne-bas-pervanesi/diger', /tuneli$/],
  ['tekne-demirleme-rihtim/irgat', /./, /rihtim\/irgat /], ['tekne-demirleme-rihtim/irgat-ekipmani', /./, /rihtim\/irgat-ekipmani/],
  // Boya, bakım
  ['tip/tik-yagi', /tik yagi$/], ['tip/tik-bakim', /\btik (?:temizleyici|parlatici|koruyucu)/], ['tip/yakit-katkisi', /(?:benzin|mazot|kislama) katkisi$|tank temizleyici/], ['tip/pas', /pas giderici|pas sokucu/], ['tip/leke-sokucu', /leke (?:cikarici|giderici)|lekesi temizleyici/],
  ['tip/motor-yikama', /motor yikama sivisi|tuz giderici/], ['tip/antifriz', /antifi?riz/], ['tip/gres', /gres$/], ['tip/buji-anahtari', /gres pompasi/], ['tip/sanziman-yagi', /sanziman|transmisyon yagi/], ['tip/hidrolik-yag', /hidrolik dumen (?:yagi|sivisi)/], ['tip/motor-yagi', /motor yagi$/],
  ['tip/yaglayici', /yaglayici|vazelin|teflon yagi$|yaglama sistemi$/], ['tip/macun', /macun/], ['tip/jelkot', /jelkot/], ['tekne-boya-bakim/epoksi-fiber-tamir-kiti', /recine seti$|fiber(?:glas)? tamir kiti/], ['tip/tiner', /tiner$|easy-flow/],
  ['tip/kisisel', /sabunu|sac kurutma/], ['tip/tuvalet-urunu', /tuvalet (?:katkisi|kagidi|fircasi)$|wc oil|dryroll/], ['tip/tuvalet-urunu', /temizleyici$/, /pis-su/], ['tip/su-aritma', /aqua clean/], ['tip/koruyucu', /su gecirmezlik|yagmur kaydirici|koruyucu polimer|vinil koruyucu|metal koruyucu|cam koruyucu|temizleyici-koruyucu/],
  ['tekne-boya-bakim/nem-alici', /nem alici/], ['tur/rapid-coat', /rapid coat/], ['tekne-boya-bakim/vernik', /vernik$/], ['tekne-boya-bakim/zimparalar', /zimpara/], ['tekne-boya-bakim/zehirli-boya', /zehirli boya|kaplamasi$|zehirlisi/], ['tekne-motor-aksami/motor-boyasi', /motor boyasi$/], ['tip/boya', /boyasi$/],
  ['tekne-boya-bakim/sabun-sampuan', /sampuani|temizlik deterjani/], ['tip/parlatici', /parlatici|cilasi|cila$|cila,|cila \||pasta|wax|canlandirici|cizik/], ['tip/temizleyici', /temizleyici|deterjani$|cleaner|scrubbis/],
  ['tekne-boya-bakim/bantlar-ve-maskeleme-sistemleri', /maskeleme bandi$/], ['tip/sap', /sapi?$|gonder$|destek ucu$|dirsek$/, /^tekne-boya/], ['tekne-boya-bakim/firca-rulo', /./, /firca-rulo/], ['tip/temizlik-fircasi', /firca$|ficasi/, /temizlik-gerecleri/],
  ['tip/temizlik-bezi', /bezi$|eldiveni$|mop$|mob$|sponge|pedi$|ovma teli|cek cek$|cekcegi$|file$/, /temizlik-gerecleri/], ['tekne-boya-bakim/is-guvenligi', /tulum$/, /is-guvenligi/],
  // Gaz, mutfak
  ['tip/gaz', /dedantor|gaz (?:hortumu|vanasi|giris adaptoru|kontrol dugmesi)|tupgaz|donusum adaptoru$|thermocouple/], ['tip/ocak-izgara', /izgara$|barbeku/], ['tekne-kabin/firin', /(?:ocakli|gomme|izgarali) firin/], ['tekne-kabin/ocak', /\bocak$/], ['tekne-kabin/firin+parca', /./, /kabin\/firin/], ['tekne-kabin/ocak+parca', /./, /kabin\/ocak/],
  ['tekne-kabin/buzdolabi', /buzdolabi/, /^(?!.*parca)tekne-kabin\/buzdolabi/], ['tekne-kabin/buzdolabi+parca', /./, /kabin\/buzdolabi/], ['tekne-kabin/kesme-servis-tablasi', /kesme (?:tahtasi|tablasi)|kesme\/servi/], ['tekne-kabin/kesme-servis-tablasi+parca', /./, /kesme-servis/],
  ['tekne-kabin/lavabo-eviye', /eviye$|lavabo$/], ['tekne-kabin/lavabo-eviye+parca', /gideri$/], ['tip/kutu', /dispenseri|copu? torbasi/], ['tip/ev-tekstili', /pecete$|el bezi$|yastik$/], ['tip/mutfak-esyasi', /./, /servis-gerecleri/],
  // Elektrik
  ['tip/ampul', /ampul/], ['tip/montaj-braketi', /montaj soketi$/], ['tip/serit-led', /serit led|razor led/], ['tip/projektor', /projekto[r]u?$|calisma lambasi$|1364142/], ['tekne-elektrik/seyir-feneri', /fener(?:i|li|leri)?\b.*\|/, /seyir-feneri(?!.*braketi)/], ['tip/montaj-braketi', /yedek taban/],
  ['tip/isik-anahtari', /\| .*(?:dimmer|switch)|anahtari?$|butonu$|kontrol dugmesi$/, /elektrik|minn/], ['tip/lamba', /lamba|spot|aplik|marine lighting|hella marine$|isigi$|led, |aydinlatma kiti$|action 10|nicole|jacob|firenze|shelia|audrey|joyce|limite|pisa|lucca|empoli|prato|vinci/, /aydinlatma|sigorta-panel|guverte|balik/],
  ['tip/veri-kablosu', /kumanda$|izolasyon kiti$/, /dis-aydinlatma/], ['tip/menfez', /cikis izgarasi$|menfez/], ['tekne-guverte/tahliye-borusu-firar-ve-micoz', /firar$/, /klima/], ['tip/hortum-baglantisi', /./, /elektrik\/klima(?!.*hortumu$)/],
  ['tip/silecek-lastigi', /silecek lasti/], ['tip/cam-yikama', /yikama (?:aparati|kiti)$|su tanki$|fiskiye/, /silecek/], ['tip/silecek-kumanda', /kontrol paneli$|kontrol anahtari$|silecek anahtari$|muhafaza$|kapak$/, /silecek/], ['tip/silecek-motoru', /silecek motoru$/], ['tip/silecek-kolu', /silecek kolu$|pantografik kol/, /silecek/],
  ['tekne-elektrik/silecek', /silecek(?: sistemi| seti)?$|agir hizmet tipi$|icin md1$/, /silecek/], ['tekne-elektrik/korna', /\bkorna$|sis kornasi$/], 
  ['tekne-elektrik/olcum-ekipmanlari', /voltmetre|ampermetre|cok fonksiyonlu|aku testi/], ['tip/kapak', /kapak(?:cik|cigi|lari)?$|kapagi$/, /elektrik|kilif|kamis-yuvasi|vinc|romork|cizme/], ['tip/kilif', /kilifi?$|kilifi? pvc/, /sahil-besleme|sigorta-panel|irgat|hatch|mangal|yelken/],
  ['tekne-elektrik/fis-ve-priz', /fis$|fisi$|priz$|prizi$|\busb (?:soket|port)|sarj soketi$|telefon adaptoru$|fis\+/], ['tekne-elektrik/cakmak-ve-aksesuarlari', /cakmak/], ['tip/devre-kesici', /devre kesici|sigorta(?: blogu| yuvasi| paneli)?$/, /aku-aksesuarlari|ycc/],
  ['tip/aku-kutusu', /aku kutusu$|aku braketi$|sabitleme braketi$/], ['tip/kutup-basi', /kutup basi/], ['tip/aku-salteri', /aku salteri|ayirma salteri$|sarj rolesi$|aku izolatoru$|birlestirici$/], ['tekne-elektrik/sigorta-panel-switch-ve-aksesuarlari', /sigorta(?: blogu| paneli| yuvasi)?$|termal devre/, /elektrik|minn/], ['tip/etiket', /etiket seti$/],
  ['tip/kablo-duzeni', /kablo (?:kelepcesi|spirali|muhafazasi)|sabitleme koprusu$|makaron$|flexo|spirali icin|sabitleme parcasi$|\bf6\b|tutucu$/, /devre-elemanlari|kumanda-teli/], ['tip/kablo-terminali', /kablo (?:terminal|konnektor|gecis)|kablosu terminali$|konnektoru$/, /devre-elemanlari/], ['tip/terminal-blogu', /terminal|busbar/, /devre-elemanlari/], ['tip/kablo', /kablo$|kablosu$/],
  ['tekne-elektrik/kontak-anahtari', /kontak anahtari/], ['tekne-elektrik/sarj-ekipmani-invertor', /konvertor$|redresor$|sarj (?:regulatoru|soketi)$|kontrol cihazi$|izolator$/],
  // Dümen, kumanda
  ['tip/hidrolik-yag', /dumen yagi$/], ['tekne-dumen-kumanda/direksiyon-simidi', /simidi$|\| dumen$|vertice|cesca/, /dumen-kumanda/], ['tekne-dumen-kumanda/direksiyon-ekipmani', /gobek kapagi$|topuzu$/], ['tip/sensor', /aci gostergesi$|aci sensoru$/], ['tekne-dumen-kumanda/direksiyon-sistemi', /dumen (?:spirali|kutusu|sistemi)$/], ['tekne-dumen-kumanda/hidrolik-dumen-sistemi', /./, /hidrolik-dumen/],
  // Güvenlik
  ['tekne-guverte/merdiven', /merdiveni?$/, /guvenlik|guverte|sisme/], ['tip/kurtarma', /kurtarma|isikli samandira/, /guvenlik/], ['tip/yangin-portu', /yangin portu$/], ['tip/yangin-battaniyesi', /battaniye/], ['tip/isaret', /kure$|konik$/, /acil-durum/], ['tip/ayna-isaret', /sinyal aynasi$/], ['tip/onarim-bandi', /silikon bant$|tapa kiti$/],
  ['tekne-guvenlik/can-simidi', /can simidi(?: seti)?$/], ['tip/guvenlik-tasiyici', /braketi$|reflektor icin|montaj kiti$|kutu$|kilit$|sondurucu yuvasi$/, /guvenlik|plastik-kapak/], ['tip/kurtarma', /can simidi ipi$/], ['tekne-su-sporu/yuzdurme-yardimcisi', /yuzdurme yardimcisi|aqua grip/], ['tip/emniyet-kemeri', /emniyet (?:kemeri|kayisi|halati)|lyf'safe/], ['tip/can-yelegi-parca', /kullanim kiti$|co2 tup|can yelegi isigi$/],
  ['tekne-guvenlik/can-yelegi', /can yelegi$/], ['tekne-guvenlik/ilk-yardim-kiti', /ilk yardim/], ['tekne-guvenlik/gaz-alarmi', /gaz dedektoru$/], ['tekne-guvenlik/radar-reflektoru', /radar reflektoru$/],
  // Giyim, hediyelik
  ['tekne-giyim/ayakkabi', /sandalet|ayakkabi$/], ['tip/siperlik', /siperlik/], ['tip/yelkenci-giysi', /salopet$|ceket$|yagmurluk$|tulum$|ic giysi|uzun kollu/], ['tekne-giyim/pantolon-sort', /pantolon$/], ['tekne-giyim/yelken-elbisesi', /islak elbise/], ['tekne-giyim/eldiven', /yelken eldiveni$/],
  ['tip/rozet', /rozet/], ['tip/dekor', /kalemlik|tutucu$|saati$|panosu$|queaz/, /hediyelik/], ['tip/buji-anahtari', /mandal$/, /hediyelik/], ['tip/cihaz-kilifi', /kilifi$/, /hediyelik/],
  // Halat, güverte
  ['tur/elastik-halat', /elastik halat|sarma lastigi$|shock$/], ['tur/usturmaca-halati', /usturmaca (?:halati|ipi)/], ['tekne-guverte/usturmaca-ve-ekipmani', /usturmaca(?:si)?$/], ['tur/usturmaca-aksesuari', /usturmaca|kose tekerlegi$/], ['tekne-demirleme-rihtim/iskele-halati-esnetici', /esneticisi$/],
  ['tip/tel-terminali', /norsmen|sivamali saplama|terminal yuvasi$|(?:goz|catal|t|kursun|kromaj).*\| terminal$|halat terminali$/, /yelken|halat/], ['tip/klemens', /klemens$|sikma halkasi$/], ['tip/radansa', /radansa$/], ['tip/tel-halat', /paslanmaz celik.*halat|\bizoleli halat/], ['tip/tekne-kancasi', /kanca$/],
  ['tip/bagli-ag', /\bagi$/], ['tip/kapak', /fare engelleyici/], ['tip/kilif', /koruyucu$|palanga kilifi$/, /guverte\/halat|yelken\/(?:guverte|baglanti)/], ['tip/kablo-duzeni', /makaron$/], ['tekne-yelken/makara', /makara$/, /guverte\/halat/], ['tip/sarma-ipi', /ip$|ipi$|\| ip$/, /guverte\/halat/],
  ['tip/halat-ozel', /halat$|halati$|polyester halat|top-spi|iskota|excel pro|\bd12\b|\bd2\b|globe|sirius|mandar/, /guverte\/halat|rihtim\/halat|yelken/], ['tekne-motor-aksami/motor-calistirma-ipi', /motor calistirma ipi$/],
  ['tekne-guverte/kilit', /\| kilit$|kulp\/kilit|gergili kilit/, /guverte\/(?:kilit|kulp)/], ['tip/kapi-aksami', /kapi|pencere stoperi|kapama mandali$/, /guverte\/(?:kilit|diger)|kabin/], ['tip/kilit-karsiligi', /kilit aynasi$|kilit seti$/], ['tekne-kabin/kilit', /kilit$/, /kabin\/kilit/], ['tip/guvenlik-tasiyici', /motor kilidi$/],
  ['tip/dolap-kulbu', /cekmece\/dolap/], ['tip/kapak-tutucu', /kapak tutucu|yukseklik ayarlayici/], ['tip/yay', /yay$/], ['tip/koltuk-ayagi', /koltuk ayagi$|doner alt tablasi$/], ['tip/masa-ayagi', /masa (?:ayagi|ayaklari|braketi|tablasi)|\| (?:montaj tabani|alt montaj tabani|montaj parcasi|braket)$/, /masa/], ['tip/minder', /minder$/], ['tekne-kabin/koltuk-ve-aksesuari', /koltuk$/], ['tip/kilif', /koltuk kilifi$|koruyucu kilif/], ['tip/sirtlik', /./, /kabin\/koltuk/],
  ['tekne-guverte/masa-ve-sandalye', /sehpasi$/], ['tip/bayrak-soketi', /bayrak diregi soketi$|bayrak baglama/], ['tip/bayrak', /bayragi$/], ['tekne-guverte/bayrak-ve-bayrak-diregi', /bayrak diregi$/],
  ['tekne-guverte/koc-boynuzu-ve-kurtagzi', /koc boynuzu$|kurtagzi$/], ['tip/halka-mapa', /mapa|kaldirma gozu|\| (?:halka|kopru)$|kopru\b|\baski$|baglama halkasi$|baba,/], ['tip/firdondu-celik', /firdondu/, /cipa|yelken|zincir/], ['tip/zincir-kilidi', /(?:kilit|kilidi)$|karabina$|konnektoru$|shackle|yumusak blok|ek baklasi/, /cipa|zincir|paslanmaz|yelken\/(?:baglanti|stoper)/],
  ['tip/kopilya', /kopilya|\| pim$/], ['tekne-demirleme-rihtim/cipa', /cipasi?$/], ['tekne-guverte/kakic', /kakic ucu$/], ['tekne-guverte/kupeste-fitili', /fitil/, /kupeste/], ['tekne-guverte/kurek-iskarmoz', /kurek|kuregi$|iskarmoz/, /^(?!.*romork)/],
  ['tip/platform', /platform$/, /merdiven/], ['tip/vida-somun', /somun$|\| pul$|rondela|\| vida$|vida seti$|montaj pulu$/], ['tip/yalitim', /yalitim bilesigi/], ['tekne-guverte/percin-ve-vida-kapagi', /percin$/], ['tip/kapak', /vida kapagi/], ['tekne-guverte/vida-ve-civata', /civata$/],
  ['tip/boru', /celik boru/], ['tip/tapa', /\btapa(?:si)?$/, /guverte|sisme|su-sporu/], ['tip/cek-valf', /cek-valf|geri donussuz|bypass/], ['tip/anti-sifon', /antisifon|anti-sifon|air vent|havalandirma valfi$/], ['tekne-guverte/tahliye-borusu-firar-ve-micoz', /firari?$|micoz$|tahliye borusu$/, /guverte|klima|livar/],
  ['tip/hortum', /drenaj borusu$|emme borusu$/], ['tekne-guverte/vardavela-parcasi', /./, /vardavela-parcasi/],
  ['tip/tente-kumasi', /tente kumasi$|dosemelik/], ['tip/citcit', /citcit|loxx|tenax/], ['tip/toka', /toka(?:si)?$|\| kilit$|kayis, |\| kayis/, /tente/], ['tip/tente', /tente$/], ['tekne-guverte/tente-doseme-malzemesi', /tente (?:parcasi|ayagi|soketi)|ray|motafyon|gergi aparati$|cirt band|kopru|tutturma|kose baglanti|baglanti parcasi$/, /tente/],
  ['tekne-guverte/ruzgar-yon-gostergesi', /ruzgar yon gostergesi$|spar-fly|windex/], ['tip/bilgi-tabelasi', /kod tablosu/], ['tekne-guverte/plastik-kapak-dolap-yuva', /kapak$|kontrol kapagi$/, /plastik-kapak/], ['tip/plastik-kutu', /dolap$|dolabi$|yuvasi$|torpido|kutu$|kutusu$|pergellik|tasiyici$|askisi$|kelepce$/, /guverte|elektronik/],
  ['tip/basamak', /basamak plakasi$|direk basamagi$/], ['tekne-guverte/klips', /klips|tutacak$/], ['tekne-guverte/kulp-ve-tutamak', /tutamak|kulp/, /guverte|sisme|temizlik/], ['tip/buji-anahtari', /agzi anahtari$/], ['tip/tank-baglanti', /dolum agzi yuvasi$/],
  // Havalandırma
  ['tekne-havalandirma/hatch+parca', /sineklik|finisyon|guneslik|hatch (?:kilifi|bandi)|bandi$/, /havalandirma\/hatch/], ['tekne-havalandirma/lomboz+parca', /sineklik/, /lomboz/], ['tip/blower-fan', /fan$|aspirator|blower tip/], ['tip/kutu', /\| kutu$|kollektor/, /havalandirma/], ['tekne-havalandirma/havalandirma', /havalandirma|sineklik/, /^tekne-havalandirma\/havalandirma/],
  // Motor
  ['tekne-tatli-su/kelepce', /\| kelepce$/], ['tip/hortum-baglantisi', /hortumu? kon[n]?ektoru|hortum baglantisi$/, /motor|pis-su|tatli/], ['tip/panel', /hararet alarmi monitoru$/], ['tip/sensor', /sensor|musiri$|pitot|vakum gostergesi$/, /^(?!.*elektrik)/], ['tip/gosterge', /gostergesi$|gosterge$|motor zaman saati$/, /^(?!.*pis-su)/],
  ['tekne-pis-su/gosterge', /gostergesi/, /pis-su/], ['tip/kaput-kilifi', /motor kilifi$/], ['tip/motor-yikama-aparati', /motor yikama aparati$|motorlar icin yikama aparati/], ['tip/ses-kaplama', /izolasyon sungeri$|bant$|montaj pulu$/, /motor-aksami/], ['tekne-motor-aksami/kaplin', /kaplin|\bcvb\b/, /motor-aksami/], ['tip/ayna-plakasi', /ayna plakasi$/],
  ['tip/halat-kesici', /halat kesici$/], ['tip/pervane-gobegi', /pervane gobegi/], ['tip/pervane-koruyucu', /koruyucu$/, /motor-aksami\/pervane/], ['tekne-motor-aksami/pervane', /pervane$/, /^(?!.*bas-pervanesi)/], ['tip/saft', /pervane safti/], ['tip/motor-kanadi', /motor kana/], ['tekne-motor-aksami/trim-tab', /flap sistemi$/], ['tip/montaj-kiti', /./, /trim-tab/], ['tip/kayis', /v kayislari|kayis kiti$/], ['tekne-motor-aksami/buji', /buji|bujisi/], ['tekne-motor-aksami/impeller', /impeller/],
  ['tekne-motor-aksami/yag-bosaltma-pompasi', /yag degistirme sistemi$/], ['tekne-yakit-sistemi/filtre', /yakit filtre(?:si|leri)$|benzin filtresi$|mazot filtresi$|santrafujlu|(?:yakit|mazot) fltresi/], ['tip/filtre-elemani', /filtre elemani|filtresi elemani$|yag filtresi$|aqua filta|bakim kiti/], ['tip/buji-anahtari', /filtre anahtari$/], ['tip/motor', /./, /^deniz-motoru\/diger/],
  // Navigasyon, su
  ['tekne-navigasyon/pusula', /pusulasi?$/], ['tekne-navigasyon/diger', /kapak$/, /pusula/], ['tekne-pis-su/pompa', /macerator$/], ['tekne-tatli-su/kelepce', /\| kelepce takimi$/], ['tekne-pis-su/tuvalet+parca', /./, /pis-su\/tuvalet(?!.*\| tuvalet$)/],
  ['tip/seviye-gondericisi', /samandirasi?$|seviye sensoru$|cevrim kiti$/, /pis-su|tatli|yakit/], ['tip/tank-havalandirma', /havalandirma/, /pis-su|yakit/], ['tip/tank-baglanti', /baglanti kiti$|montaj kiti$|dolum konnektoru$|tank konnektoru$|gomme su girisi/, /tank|konnektoru|tatli/], 
  ['tip/batarya', /bataryasi$|mikser(?: yuvasi)?$/, /musluk/], ['tip/dus', /dus|mikser$|\| yuva$/, /dus-ve/], ['tekne-pis-su/dus-bosaltma-sistemi', /dus bosaltma/], ['tip/yikama-tabancasi', /yikama (?:kiti|tabancasi)|bayonet|su cikisi$/, /tatli-su/], ['tip/basinc-parcasi', /basinc (?:tanki|salteri|dusurucu)|valf kiti$|termostat$|rezistans/, /tatli-su/], ['tekne-tatli-su/hidrofor', /hidrofor/], ['tip/filtre-elemani', /pompa filtresi$/],
  ['tip/hortum-baglantisi', /adaptoru$|konnektoru?$|rakoru$|fiting|dirsek$|nipel$|reduksiyon|\btapa$|baglanti parcasi$/, /su\/|yakit/], ['tip/cam-yikama', /cam yikama su tanki/], ['tekne-pis-su/hortum', /pis su hortumu$/], ['tekne-sintine/hortum', /sintine hortumu$/], ['tekne-motor-aksami/hortum', /egzoz hortumu$/], ['tip/hortum', /hortum|hortumu$/, /^(?!.*yakit)/], ['tekne-pis-su/pompa', /pompasi$/, /pis-su\/pompa/],
  ['tekne-sintine/manuel-sintine-pompasi', /el pompasi$/], ['tekne-tatli-su/pompa', /(?:matkap|damacana|su) pompasi$/],
  // Yakıt
  ['tekne-yakit-sistemi/benzin-konnektoru', /benzin (?:konnektoru|puari)$|\bpuar/], ['tekne-yakit-sistemi/huni', /huni/], ['tekne-yakit-sistemi/portatif-tanklar', /tanki$/, /portatif-tank/], ['tekne-yakit-sistemi/vana', /elektro-valf$|yakit vanasi$/], ['tekne-yakit-sistemi/hortum', /hortumu$/, /yakit/], ['tekne-yakit-sistemi/diger', /./, /yakit-sistemi(?!.*(?:tanki|filtresi|bidonu)$)/],
  // Römork, su sporu
  ['tip/gergi', /gergi$/, /romork/], ['tip/romork-parca', /./, /romork-ekipmani/], ['tekne-romork/romork', /romork/, /romork\/romork/], ['tip/kayak-halati', /cek[i] (?:halkasi|ucgeni)$|(?:kayak|ringo|wakeboard) ipi$|kayak ucgeni/], ['tip/yelkenli-parca', /./, /sportif-yelkenli/], ['tip/kayak-halati', /yedekleri/, /su-kayagi/], ['tip/tutucu', /tutucu kit/],
  // Yelken
  ['tekne-guverte/ayna', /kayak aynasi$/], ['tip/montaj-braketi', /yonlendirme aparati|montaj aparati$|kopru|baglanti govdesi|ip yuvasi$/, /yelken/], ['tekne-yelken/flok-arabalari', /flok araba|kompozit araba/], ['tekne-yelken/liftin-ve-kilifi', /liftin$/], ['tekne-yelken/vinc-kolu', /vinc kolu$/], ['tip/vinc-sapi', /vinc kolu cebi/], ['tip/yelken-tamir', /yelken (?:tamir|ignesi)|dikis eldiveni$|splice/], ['tip/yelkenci-alet', /cakisi$|cozme kamasi/], ['tip/burc', /burc$/], ['tip/trapez', /trapez/],
  ['tekne-yelken/stoper-ve-kilit', /\| kilit$/, /stoper/], ['tekne-yelken/dumen-donanimlari', /ignecik|yeke|uzatma mafsali$|dumen stoperi$/], ['tip/avci-canta', /malzeme torbasi/],
  // Jeneratör, genel sonlar
  ['tip/jenerator-parca', /./, /jenerator\/(?:whisper|vetus)/], ['tip/montaj-kiti', /montaj kiti$|kiti$/], ['tip/montaj-braketi', /braketi$|montaj (?:aparati|parcasi|soketi|adaptoru)$|tekli montaj/], ['tip/tutucu', /tutucu$/], ['tip/conta', /contasi$|o-ring$/],
];

const pick = (list, key) => {
  let h = 7;
  for (const c of String(key)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return list[h % list.length];
};

/** Ürün türüne uyan öğüt listesinin anahtarı. title: kaynak başlığı; noun: bulunan tür ya da null; place: { group, subgroup }. */
export function ogutAnahtari(place, title, noun) {
  const yer = `${place.group}/${place.subgroup || 'diger'}`;
  const ad = sade(String(title || '').replace(/(\p{L}{3})\.(?=\p{L})/gu, '$1. '));
  const bas = ad.split(/,|\.\s|\s[-–(]/)[0].trim();
  const tur = sade(noun) || bas.split(/ icin /).at(-1);
  const metin = `${ad} | ${tur}`;
  for (const [key, re, grup] of YOLLAR) if (re.test(metin) && (!grup || grup.test(`${yer} ${metin}`))) return key;
  const own = SECIM[yer];
  if (own && (tur === sade(own.tur) || tur.endsWith(` ${sade(own.tur)}`))) return yer;
  return 'genel';
}

export const ogut = (place, title, noun, sku) => pick(SECIM[ogutAnahtari(place, title, noun)].cumle, `${sku}s`);
