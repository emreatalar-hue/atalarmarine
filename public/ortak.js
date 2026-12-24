// Dört tasarımın ortak parçaları: ürün verisi, ürün penceresi, arama ve sipariş listesi.
// Sayfada data-u="ürün" ürünü, data-k="kategori" kategoriyi, data-sayfa="ad" henüz yazılmamış sayfayı açar.
const URUN={
"tk250":{"ad": "Tomking TK250", "k": "motor", "n": "2,5 HP, 4 zamanlı, vitesli", "f": 43500, "w": 434, "h": 640, "t": 1},
"mfs35":{"ad": "Tohatsu MFS3.5BS", "k": "motor", "n": "3,5 HP, kısa şaft, ipli", "f": 49259, "w": 467, "h": 640, "t": 1},
"mfs6":{"ad": "Tohatsu MFS6DDS", "k": "motor", "n": "6 HP, kısa şaft, ipli", "f": 63342, "w": 479, "h": 640, "t": 1},
"mfs20":{"ad": "Tohatsu MFS20E S", "k": "motor", "n": "20 HP, kısa şaft, ipli", "f": 136074, "w": 500, "h": 640, "t": 1},
"mfs40":{"ad": "Tohatsu MFS40AETL", "k": "motor", "n": "40 HP, uzun şaft, marşlı", "f": 369210, "w": 292, "h": 602, "t": 1},
"mfs60":{"ad": "Tohatsu MFS60AETL", "k": "motor", "n": "60 HP, uzun şaft, marşlı", "f": 407758, "w": 272, "h": 597, "t": 1},
"mfs90":{"ad": "Tohatsu MFS 90A-ETL", "k": "motor", "n": "90 HP, uzun şaft, marşlı", "f": 578544, "w": 287, "h": 640, "t": 1},
"bft200":{"ad": "Tohatsu BFT 200D XU", "k": "motor", "n": "200 HP, ekstra uzun şaft", "f": 1212166, "w": 292, "h": 640, "t": 1},
"f300":{"ad": "Mercury F 300 XL VER", "k": "motor", "n": "300 HP, ekstra uzun şaft", "f": 1967044, "w": 294, "h": 600, "t": 1},
"spirit1":{"ad": "ePropulsion Spirit 1.0 Plus", "k": "elektrikli", "n": "1 kW, bataryası üzerinde", "f": 148107, "w": 413, "h": 640, "t": 1},
"spirit2":{"ad": "ePropulsion Spirit 2", "k": "elektrikli", "n": "2 kW, uzun şaft", "f": 200000, "w": 480, "h": 640, "t": 1},
"cruise3":{"ad": "Torqeedo Cruise 3.0 TS", "k": "elektrikli", "n": "3 kW, kısa şaft, yekeli", "f": 226789, "w": 420, "h": 561, "t": 1},
"x12":{"ad": "ePropulsion X12", "k": "elektrikli", "n": "12 kW", "f": 716271, "w": 296, "h": 560, "t": 1},
"xcape230":{"ad": "X-Cape ahşap tabanlı bot, 230 cm", "k": "bot", "n": "Şişme omurga, ahşap taban", "f": 46653, "w": 640, "h": 344, "t": 1},
"ultra290":{"ad": "Highfield Ultralite 290", "k": "bot", "n": "Alüminyum taban, 290 cm", "f": 174871, "w": 423, "h": 560, "d": 1},
"classic340":{"ad": "Highfield Classic 340", "k": "bot", "n": "Alüminyum taban, 340 cm", "f": 297837, "w": 560, "h": 422, "d": 1},
"jf420":{"ad": "Joker JF 420 PST", "k": "bot", "n": "Fiber taban, 6 kişilik", "f": 597058, "w": 589, "h": 406, "t": 1},
"piranha":{"ad": "Humminbird PiranhaMax 4", "k": "elektronik", "n": "4,3 inç renkli ekran, 180 m derinlik", "f": 12358, "w": 208, "h": 396},
"helix5":{"ad": "Humminbird HELIX 5 CHIRP GPS G2", "k": "elektronik", "n": "5 inç ekran, dahili GPS, 450 m derinlik", "f": 28115, "w": 465, "h": 339},
"helix7":{"ad": "Humminbird HELIX 7 CHIRP DS GPS G4", "k": "elektronik", "n": "7 inç ekran, 1024 x 600 piksel", "f": 47039, "w": 442, "h": 277},
"radar":{"ad": "Humminbird HB2124 CHIRP radar", "k": "elektronik", "n": "24 deniz mili menzil", "f": 165294, "w": 640, "h": 363},
"vhf":{"ad": "Shakespeare 5250 Skinny Mini VHF anteni", "k": "elektronik", "n": "Boyu 91 cm", "f": 5951, "w": 101, "h": 482},
"hf743":{"ad": "Ritchie Helmsman HF-743 pusula", "k": "navigasyon", "n": "Gömme, 102 mm montaj deliği", "f": 20713, "w": 552, "h": 578},
"ss5000":{"ad": "Ritchie Supersport SS-5000 pusula", "k": "navigasyon", "n": "Gömme pusula", "f": 75556, "w": 586, "h": 552},
"durbun":{"ad": "Vetus 7x50 marin dürbün", "k": "navigasyon", "n": "Su geçirmez, çanta ve askılı", "f": 8875, "w": 530, "h": 449},
"sekstant":{"ad": "Davis sekstant", "k": "navigasyon", "n": "Göksel seyir için", "f": 26981, "w": 489, "h": 455},
"heroes":{"ad": "Quick HEROES 1700 ırgat", "k": "demirleme", "n": "1700 W, 12 V, 12/13 mm kavaleta", "f": 380964, "w": 579, "h": 461},
"trefoil":{"ad": "Osculati Trefoil çıpa", "k": "demirleme", "n": "5 kg", "f": 13202, "w": 552, "h": 439},
"delta":{"ad": "Lewmar Delta çıpa", "k": "demirleme", "n": "4 kg, pulluk tipi, 4-7 m tekneler için", "f": 9325, "w": 547, "h": 309},
"samandira":{"ad": "Nuova Rade tonoz şamandırası", "k": "demirleme", "n": "32 cm, plastik", "f": 7492, "w": 570, "h": 488},
"zincir":{"ad": "Quick zincir sayaçlı panel", "k": "demirleme", "n": "3,5 inç renkli ekran, IP67", "f": 37038, "w": 579, "h": 568},
"ahsapdumen":{"ad": "Osculati ahşap dümen", "k": "dumen", "n": "42 cm, paslanmaz çelik tutamaklı", "f": 14564, "w": 640, "h": 640},
"kumanda":{"ad": "SeaStar CH2800/2850 kumanda kolu", "k": "dumen", "n": "Paslanmaz çelik, yana montaj", "f": 20958, "w": 328, "h": 581},
"daponte":{"ad": "Isotta Daponte direksiyon", "k": "dumen", "n": "35 cm, gerçek deri tutamak", "f": 30804, "w": 531, "h": 596},
"hidrolik":{"ad": "Seafirst hidrolik dümen sistemi", "k": "dumen", "n": "Hidrolik set", "f": 62041, "w": 592, "h": 355},
"bowpro":{"ad": "Vetus Bow Pro BOWA0762", "k": "pervane", "n": "24 V, 76 kgf itme, 185 mm tünel", "f": 279185, "w": 383, "h": 563},
"quickbas":{"ad": "Quick baş pervanesi, 185 mm", "k": "pervane", "n": "12 V, 1,5 kW, 30 kgf itme", "f": 139089, "w": 292, "h": 590},
"baspanel":{"ad": "Vetus baş pervanesi paneli", "k": "pervane", "n": "Joystickli, 85 x 85 mm", "f": 14035, "w": 640, "h": 527},
"canyelegi":{"ad": "Osculati şişme can yeleği", "k": "guvenlik", "n": "Elle çekilerek şişer, kemerli", "f": 6444, "w": 547, "h": 576},
"cansimidi":{"ad": "Osculati can simidi", "k": "guvenlik", "n": "65 cm çap", "f": 3395, "w": 575, "h": 488},
"cansali":{"ad": "Eurovinil ISO 9650-1 can salı", "k": "guvenlik", "n": "6 kişilik, 24 saat üzeri tip", "f": 113629, "w": 559, "h": 402},
"ilkyardim":{"ad": "Osculati ilk yardım çantası", "k": "guvenlik", "n": "24 x 25 x 12 cm", "f": 2174, "w": 548, "h": 572},
"merdiven":{"ad": "Osculati EasyUp teleskopik merdiven", "k": "guverte", "n": "4 basamak, açık boyu 119 cm", "f": 24884, "w": 229, "h": 587},
"kocboynuzu":{"ad": "Osculati gömme koç boynuzu", "k": "guverte", "n": "164 mm, AISI 316 paslanmaz çelik", "f": 2724, "w": 592, "h": 290},
"pasarella":{"ad": "Osculati pasarella", "k": "guverte", "n": "160 x 28 cm, 11 kg", "f": 59356, "w": 277, "h": 577},
"kulp":{"ad": "Osculati Eclipse gömme kulp", "k": "guverte", "n": "Parlak paslanmaz çelik, 100 mm", "f": 6968, "w": 582, "h": 407},
"c47":{"ad": "Vitrifrigo C47 taşınabilir buzdolabı", "k": "kabin", "n": "47 litre, 12/24 V", "f": 71409, "w": 558, "h": 424},
"c85":{"ad": "Vitrifrigo C85i buzdolabı", "k": "kabin", "n": "85 litre, dahili soğutucu", "f": 80335, "w": 490, "h": 558},
"firin":{"ad": "Eno Ultim 3 fırın", "k": "kabin", "n": "3 ocaklı, ızgaralı, 19 L fırın", "f": 112477, "w": 590, "h": 566},
"izgara":{"ad": "Eno Nomad gazlı ızgara", "k": "kabin", "n": "3,2 kW", "f": 47463, "w": 518, "h": 592},
"navled":{"ad": "Hella NaviLED üç renkli fener", "k": "elektrik", "n": "2 deniz mili menzil, IP67", "f": 37667, "w": 439, "h": 520},
"projektor":{"ad": "Marinco Precision projektör", "k": "elektrik", "n": "24 V, kablosuz kumandalı, 280 m hüzme", "f": 27975, "w": 529, "h": 490},
"gunes":{"ad": "Osculati Enecom güneş paneli", "k": "elektrik", "n": "185 Wp, esnek, 2,6 kg", "f": 49140, "w": 325, "h": 586},
"sarj":{"ad": "ProMariner ProTournament 360", "k": "elektrik", "n": "36 A, 4 çıkışlı akü şarj cihazı", "f": 54819, "w": 584, "h": 419},
"rulemate":{"ad": "Rule-Mate sintine pompası", "k": "sintine", "n": "RM500B, 12 V, tam otomatik", "f": 5155, "w": 594, "h": 432},
"waterbuster":{"ad": "Attwood Waterbuster portatif pompa", "k": "sintine", "n": "Saatte 750 litre", "f": 4663, "w": 386, "h": 451},
"parmax":{"ad": "Jabsco Par-Max 4 sintine pompası", "k": "sintine", "n": "Model 31705-0092, 3 kg", "f": 19803, "w": 593, "h": 389},
"orbit":{"ad": "Ronstan Orbit 55 vitesli makara", "k": "yelken", "n": "20:1 redüksiyon, 250 kg", "f": 19930, "w": 316, "h": 368},
"camkilit":{"ad": "Ronstan RF 5010 cem kilit", "k": "yelken", "n": "3-12 mm halat", "f": 2425, "w": 385, "h": 385},
"mxevo":{"ad": "Wichard MXEvo mandar kilidi", "k": "yelken", "n": "MX6, ana yelken için", "f": 3573, "w": 432, "h": 531},
"fun3":{"ad": "Connelly Fun 3 ringo", "k": "susporu", "n": "3 kişilik, oturarak ya da diz üstünde", "f": 34912, "w": 555, "h": 442, "t": 1},
"hotrod":{"ad": "Connelly Hot Rod ringo", "k": "susporu", "n": "1 yetişkin ya da 2 çocuk, yatarak", "f": 25335, "w": 558, "h": 245, "t": 1},
"bigo":{"ad": "Connelly Big O ringo", "k": "susporu", "n": "1 kişilik, 152 cm", "f": 16993, "w": 560, "h": 553, "t": 1},
"sup":{"ad": "Connelly Classic kürek sörfü", "k": "susporu", "n": "Epoksi gövde, karbon kürekli", "f": 154480, "w": 118, "h": 559},
"softy":{"ad": "Connelly Softy kürek sörfü", "k": "susporu", "n": "Yumuşak üst yüzey, 350 cm", "f": 84037, "w": 143, "h": 601, "t": 1},
"mirage":{"ad": "Connelly Mirage kneeboard", "k": "susporu", "n": "Yumuşak pedli diz kayağı", "f": 19217, "w": 637, "h": 375, "t": 1},
"navbow":{"ad": "Sublue Navbow", "k": "scooter", "n": "3 kademeli hız, 40 m derinlik", "f": 74252, "w": 640, "h": 441, "t": 1},
"manta":{"ad": "Asiwo Manta, turuncu", "k": "scooter", "n": "3 hız seçeneği, tek batarya", "f": 23995, "w": 508, "h": 248},
"vapor":{"ad": "Sublue Vapor, sarı", "k": "scooter", "n": "9 km/sa hız, 40 m derinlik", "f": 204970, "w": 559, "h": 406},
"jigging":{"ad": "Protackle Ocean Master 7000", "k": "balik", "n": "Jigging makinesi, 580 g", "f": 9063, "w": 523, "h": 574},
"sabre":{"ad": "Protackle Sabre ProJigger", "k": "balik", "n": "6.0:1 dişli oranı, 720 g", "f": 16184, "w": 553, "h": 289},
"kamis":{"ad": "Attwood kamış yuvası", "k": "balik", "n": "Ağır hizmet, 180° ayarlı", "f": 1985, "w": 448, "h": 483},
"kepce":{"ad": "Protackle teleskopik kepçe", "k": "balik", "n": "LN0506, 137 cm", "f": 2719, "w": 600, "h": 508},
"temizleyici":{"ad": "Star Brite temizleyici ve parlatıcı", "k": "bakim", "n": "Gövde bakımı", "f": 3261, "w": 286, "h": 588},
"cila":{"ad": "Star Brite marin cila", "k": "bakim", "n": "Gövde bakımı", "f": 1900, "w": 247, "h": 564},
"tik":{"ad": "Barka Teak Wonder tik koruyucu", "k": "bakim", "n": "Tik güverte için", "f": 2850, "w": 231, "h": 299}
};
const KAT={"motor": "Benzinli motorlar", "elektrikli": "Elektrikli motorlar", "bot": "Botlar", "elektronik": "Elektronik", "navigasyon": "Navigasyon", "demirleme": "Demirleme", "dumen": "Dümen ve kumanda", "pervane": "Baş pervanesi", "guvenlik": "Can güvenliği", "guverte": "Güverte donanımı", "kabin": "Kabin ve mutfak", "elektrik": "Işık ve elektrik", "sintine": "Sintine pompaları", "yelken": "Yelken donanımı", "susporu": "Su sporları", "scooter": "Su altı scooterları", "balik": "Olta ve balıkçılık", "bakim": "Temizlik ve bakım"};
const WA='https://wa.me/905321714864';
const para=n=>'₺'+n.toLocaleString('tr-TR');
const gorsel=(i,ek='')=>`<img src="img/u-${i}.webp" width="${URUN[i].w}" height="${URUN[i].h}" alt="" loading="lazy"${ek}>`;
{
const kucult=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const ES={bot:'şişme bot boat',susporu:'su sporu',demirleme:'çapa',motor:'deniz motoru dıştan takma',elektrikli:'deniz motoru dıştan takma'},EU={piranha:'balık bulucu',helix5:'balık bulucu',helix7:'balık bulucu',sup:'sup paddle',softy:'sup paddle',delta:'demir',trefoil:'demir',canyelegi:'can yelegi'};
const ara=q=>{const w=kucult(q).split(/\s+/);return Object.keys(URUN).filter(i=>{const u=URUN[i],m=kucult(u.ad+' '+u.n+' '+KAT[u.k]+' '+(ES[u.k]||'')+' '+(EU[i]||''));return w.every(x=>m.includes(x))})};
let sepet={};try{sepet=JSON.parse(localStorage.getItem('atalar-sepet'))||{}}catch{}
for(const i in sepet)if(!URUN[i])delete sepet[i];
document.head.insertAdjacentHTML('beforeend',`<style>
#pen{width:min(880px,calc(100vw - 24px));max-width:none;max-height:min(86dvh,820px);padding:0;border:0;border-radius:var(--pen-r,0);background:#fff;color:#0b2545;font:16px/1.5 var(--govde);overflow:auto;overscroll-behavior:contain}
#pen::backdrop{background:rgba(6,20,38,.62)}
#pen *{box-sizing:border-box}
.pen-ust{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;background:#fff;padding:10px 10px 10px 24px;border-bottom:1px solid #d8dfe6}
.pen-ust h2{margin:0;font:var(--pen-bas,600 24px/1.2 var(--bas));letter-spacing:0;color:inherit;text-transform:none}
#pen button{font:inherit;color:inherit;cursor:pointer}
.pen-x{flex:none;width:48px;height:48px;border:0;background:none;display:grid;place-items:center}
.pen-ic{padding:24px}.pen-ic p{margin:0;max-width:none;color:inherit;font-size:16px}
.pen-tek{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;align-items:center}
.pen-tek>img{width:100%;height:min(360px,44vh);object-fit:contain}
.pen-ic .pen-f.pen-f{font-size:32px;font-weight:700;line-height:1.2;margin:14px 0 18px!important}
.pen-d{display:flex;flex-wrap:wrap;gap:10px}
#pen .pen-d>*{display:inline-flex;align-items:center;justify-content:center;text-align:center;min-height:48px;padding:8px 22px;border:2px solid #0b2545;background:none;color:#0b2545;font-weight:600;text-decoration:none}
#pen .pen-d>.ana{background:var(--vurgu,#c8102e);border-color:var(--vurgu,#c8102e);color:var(--vurgu-y,#fff)}#pen .pen-d>.ana:hover{background:#0b2545;border-color:#0b2545;color:#fff}
.pen-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;list-style:none;margin:0;padding:0}
#pen .pen-l button{display:flex;flex-direction:column;width:100%;height:100%;text-align:left;border:1px solid #d8dfe6;background:#fff;padding:14px;gap:4px}
#pen .pen-l button:hover{border-color:#0b2545}.pen-l img{width:100%;height:120px;object-fit:contain;margin-bottom:8px}
.pen-l b{line-height:1.3}.pen-l span{font-size:14px;color:#4a5b6d;line-height:1.4}.pen-l strong{margin-top:auto;padding-top:6px;font-size:18px}
.pen-s{list-style:none;margin:0 0 20px;padding:0}.pen-s li{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:6px 14px;align-items:center;padding:12px 0;border-bottom:1px solid #d8dfe6}
.pen-s img{width:64px;height:56px;object-fit:contain}.pen-s b{overflow-wrap:anywhere;display:block;line-height:1.3}
.adet{display:flex;align-items:center}.adet button{width:44px;height:44px;border:1px solid #9aa8b6;background:#fff;font-size:20px!important}.adet span{min-width:34px;text-align:center;font-weight:700}
#pen :focus-visible{outline:3px solid #0b2545;outline-offset:2px}
@media(max-width:620px){.pen-ic{padding:18px}.pen-ust{padding-left:18px}.pen-tek{grid-template-columns:1fr;gap:16px}.pen-tek>img{height:220px}.pen-l{grid-template-columns:repeat(2,minmax(0,1fr))}#pen .pen-l button{padding:10px}#pen .pen-d>*{flex:1 1 100%}}
@media(max-width:420px){.pen-s li{grid-template-columns:64px minmax(0,1fr)}.pen-s .adet{grid-column:2}}
[data-sepet]{position:relative}[data-sepet] [data-sepet-say]{position:absolute!important;left:50%;top:-1px;min-width:20px!important;line-height:20px!important;padding:0 5px!important;font-size:13px!important;border-radius:10px!important;text-align:center}
@media(min-width:761px){[data-sepet] [data-sepet-say]{left:12px}}
</style>`);
document.body.insertAdjacentHTML('beforeend','<dialog id="pen" aria-labelledby="pen-b"><div class="pen-ust"><h2 id="pen-b"></h2><button class="pen-x" aria-label="Kapat"><svg width="22" height="22" viewBox="0 0 22 22" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m4 4 14 14M18 4 4 18"/></svg></button></div><div class="pen-ic"></div></dialog>');
const pen=document.getElementById('pen'),bas=document.getElementById('pen-b'),ic=pen.querySelector('.pen-ic');
const ac=(b,h)=>{bas.textContent=b;ic.innerHTML=h;pen.scrollTop=0;if(!pen.open)pen.showModal()};
const wa=t=>`${WA}?text=${encodeURIComponent(t)}`;
const urun=i=>{const u=URUN[i];ac(u.ad,`<div class="pen-tek">${gorsel(i)}<div><p>${KAT[u.k]}</p><p>${u.n}</p><p class="pen-f">${para(u.f)}</p><div class="pen-d"><button class="ana" data-ekle="${i}">Sepete ekle</button><a href="${wa(`Merhaba, ${u.ad} hakkında bilgi almak istiyorum.`)}" target="_blank" rel="noopener">WhatsApp'tan sorun</a><button data-k="${u.k}">Benzerlerini görün</button></div></div></div>`)};
const liste=(b,l)=>ac(b,l.length?`<ul class="pen-l">${l.map(i=>`<li><button data-u="${i}">${gorsel(i)}<b>${URUN[i].ad}</b><span>${URUN[i].n}</span><strong>${para(URUN[i].f)}</strong></button></li>`).join('')}</ul>`:`<p>Bu aramayla eşleşen ürün yok. Aradığınız parçayı yazın, birlikte bulalım.</p><div class="pen-d" style="margin-top:18px"><a class="ana" href="${wa('Merhaba, bir parça arıyorum: ')}" target="_blank" rel="noopener">WhatsApp'tan yazın</a></div>`);
const say=()=>{const n=Object.values(sepet).reduce((a,b)=>a+b,0);document.querySelectorAll('[data-sepet-say]').forEach(e=>{e.textContent=n;e.hidden=!n});try{localStorage.setItem('atalar-sepet',JSON.stringify(sepet))}catch{}};
const sepetAc=()=>{const l=Object.keys(sepet);if(!l.length)return ac('Sepetim','<p>Sepetiniz boş. Bir ürünü açıp “Sepete ekle” düğmesine basın.</p>');
  const t=l.reduce((a,i)=>a+URUN[i].f*sepet[i],0);
  ac('Sepetim',`<ul class="pen-s">${l.map(i=>`<li>${gorsel(i)}<div><b>${URUN[i].ad}</b>${para(URUN[i].f*sepet[i])}</div><div class="adet"><button data-ad="${i},-1" aria-label="${URUN[i].ad} adedini azalt">−</button><span>${sepet[i]}</span><button data-ad="${i},1" aria-label="${URUN[i].ad} adedini artır">+</button></div></li>`).join('')}</ul><p>Toplam, örnek fiyatlarla. Kesin fiyatı ve stok durumunu WhatsApp'tan bildiririz.</p><p class="pen-f" style="margin-top:0!important">${para(t)}</p><div class="pen-d"><a class="ana" href="${wa('Merhaba, şu ürünler için fiyat ve stok bilgisi istiyorum:\n'+l.map(i=>`${sepet[i]} x ${URUN[i].ad}`).join('\n'))}" target="_blank" rel="noopener">Listeyi WhatsApp'tan gönderin</a></div>`)};
window.araUrun=ara;
window.sepeteEkle=l=>{l.forEach(i=>sepet[i]=(sepet[i]||0)+1);say();sepetAc()};
document.addEventListener('click',e=>{
  if(e.target===pen||e.target.closest('.pen-x'))return pen.close();
  const t=e.target.closest('[data-u],[data-k],[data-ad-ara],[data-sayfa],[data-sepet],[data-ekle],[data-ad]');if(!t)return;
  const d=t.dataset;if(t.tagName==='A'&&t.getAttribute('href')==='#')e.preventDefault();
  if(d.ekle)sepeteEkle([d.ekle]);
  else if(d.ad){const [i,n]=d.ad.split(',');sepet[i]+=+n;if(sepet[i]<1)delete sepet[i];say();sepetAc()}
  else if(d.u)urun(d.u);
  else if(d.adAra)liste(d.baslik,Object.keys(URUN).filter(i=>kucult(URUN[i].ad).includes(kucult(d.adAra))));
  else if(d.k)liste(d.k.split(' ').map(k=>KAT[k]).join(', '),Object.keys(URUN).filter(i=>d.k.split(' ').includes(URUN[i].k)));
  else if(d.sayfa)ac(d.sayfa,'<p>Bu sayfa hazırlanıyor. Bizi arayın: 0232 504 86 33. WhatsApp’tan yazın: 0532 171 48 64.</p>');
  else sepetAc()});
document.querySelectorAll('form[role=search]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const q=f.querySelector('input').value.trim();if(!q)return;
  liste(`“${q}” araması`,ara(q))}));
say();
}
