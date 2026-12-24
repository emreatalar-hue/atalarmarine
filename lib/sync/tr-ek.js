// Ürün metni kurarken gereken Türkçe ekler ve ürün türü sözcükleri (saf).
const low = (s) => String(s || '').replace(/\bImpeller/g, 'impeller').toLocaleLowerCase('tr-TR');

// Kurala uymayan tamlayan ekleri (son sözcüğe göre).
const GEN = {
  su: 'suyun', kilit: 'kilidin', kakıç: 'kakıcın', vinç: 'vincin', dolap: 'dolabın', kitap: 'kitabın', saat: 'saatin', terminal: 'terminalin', bant: 'bandın', valf: 'valfin', 'çek-valf': 'çek-valfin', ampul: 'ampulün', macerator: "macerator'ün", kanat: 'kanadın', gps: "GPS'in", hatch: "hatch'in", blower: "blower'ın",
  wakeboard: "wakeboard'un", kneeboard: "kneeboard'un", wakeskate: "wakeskate'in", tab: "tab'ın", 't-top': "T-Top'un", waterlock: "waterlock'un", switch: "switch'in", downrigger: "downrigger'ın", outrigger: "outrigger'ın",
  dynaplate: "dynaplate'in", boiler: "boiler'ın", sweatshirt: "sweatshirt'ün", ringo: 'ringonun', kontrol: 'kontrolün', shackle: "shackle'ın", süzgeç: 'süzgecin',
};
const VOWELS = 'aıoueiöü';
const HARMONY = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' };

/** Tamlayan eki: "sintine pompası" → "sintine pompasının", "bardaklık" → "bardaklığın", "halat" → "halatın". */
export function tamlayan(phrase) {
  const words = String(phrase).split(' ');
  const last = words.pop();
  // Tireli sözcükte son parça belirler: "elektro-valf" → elektro-valfin.
  const [, pre, tail] = /^(.*-)?([^-]+)$/.exec(last) || [null, '', last];
  const own = Object.hasOwn(GEN, low(last)) ? GEN[low(last)] : Object.hasOwn(GEN, low(tail)) ? (pre || '') + GEN[low(tail)] : null;
  if (own) return [...words, own].join(' ');
  const vs = [...low(last)].filter((c) => VOWELS.includes(c));
  const h = HARMONY[vs.at(-1)] || 'i';
  let stem = last;
  if (VOWELS.includes(low(last).at(-1))) stem += 'n';
  else if (vs.length > 1 && /[aeıioöuü]k$/u.test(low(last))) stem = `${last.slice(0, -1)}ğ`;
  return [...words, `${stem}${h}n`].join(' ');
}

// Tek başına tür adı olan son sözcükler ("Esnek klips" → klips).
const BARE = new Set(
  ('lamba kilit yem menteşe buzdolabı havalandırma sigorta pusula iğne şamandıra kulp ampul merdiven fırdöndü çapari korna terminal koltuk pompa tuvalet hidrofor tutucu misina halat kapak yuva anahtarlık temizleyici projektör çıpa priz stoper firar vana ' +
    'makara koruyucu ringo kamış dümen fırça tişört tutya hatch kaşık bardaklık paspas makine kanca blower anahtar tutamak musluk voltmetre fiş kablo pantolon hoparlör mapa kravat waterlock halka valf fırın ocak wakeboard usturmaça manika cıvata pervane ' +
    'flatör klips boiler kumanda toka lomboz ampermetre spot sineklik kakıç miçoz pasarella kürek ayakkabı hortum dondurucu direk motor eviye çıkarıcı dürbün adaptör gönderici şapka platform cila klemens redresör ızgara bant tepsi susturucu macun dolap çizme ' +
    'kalemlik kova kutu kase kayak römork rulo tente parlatıcı jeneratör lavabo zincir mikser bezel tulum makas salopet taşıyıcı peçete bardak tiner konnektör ayırıcı ip ırgat konvertör reflektör loça dirsek ısıtıcı tabla pergel vinç kelepçe somun amortisör ' +
    'mangal buzluk küllük eldiven mont ceket gömlek kazak çanta huni bidon filtre gösterge kamera radar anten kampana şemsiye matafora vantilatör klima silecek çakmak röle invertör vernik zımpara impeller buji kaplin antisifon liftin çatal bıçak tabak sürahi ' +
    'nipel rakor manşon vida pul perçin fitil çek-valf sifon süzgeç bot t-top outrigger downrigger kneeboard wakeskate maske şnorkel palet yelken trapez yeke ayna masa sandalye fener battaniye havlu yastık bornoz kaban yağmurluk atkı bere çorap kılıf switch kol sap termostat braket kapakçık tapa iğnecik dengeleyici sonlandırıcı o-ring izolatör askı mandal sökücü spatula minder birleştirici kurşun makaron sıyırıcı gres mafsal pim çıkartma megafon radansa elektro-valf ' +
    'yapıştırıcı anti-sifon karabina şort macerator bumba salma tutacak kurtağzı').split(' ')
);
// Tamlama isteyen son sözcükler: önündeki sözcükle birlikte alınır ("Merdiven Lambası" → merdiven lambası).
const POSS = new Set(
  ('lambası feneri paneli kiti pompası yuvası braketi menteşesi sistemi kolu konnektörü kilidi tankı ayağı göstergesi iğnesi şamandırası şalteri hortumu anahtarı kablosu seti bloğu filtresi anteni makarası makinesi kesici kutusu ağzı ağızı çantası adaptörü simidi kılıfı motoru kapağı ' +
    'direği boynuzu aparatı yağı takımı soketi modülü parçası yeleği ipi fitili bandı tutyası stoperi başlığı çıkışı yedeği borusu prizi merdiveni plakası halkası halatı terminali cihazı muhafazası uzatması lastiği sensörü girişi tablası körüğü kanadı flatörü valfi kemeri reflektörü katkısı ' +
    'mapası butonu aynası takozu esneticisi spirali ünitesi zokası bataryası rakoru tabanı süzgeci arabası hoparlörü rayı kayışı projektörü sörfü süngeri bağlantısı sandalyesi askısı çakısı alıcı yapıcı fişi bezi kelepçesi dedektörü dolabı firarı izolatörü kovası sayacı salı rölesi vanası ' +
    'kancası kaplaması saati klipsi tapası bağlaması makası tekerleği tahtası regülatörü jeneratörü kayağı vinci küreği deterjanı pedi yatağı koltuğu bayrağı eldiveni ampulü balatası contası flanşı örtüsü masası minderi yayı pimi şampuanı boyası yapıştırıcısı fırçası söndürücü söndürücüsü alarmı ' +
    'tuvaleti gideri kılavuzu rehberi haritası levhası camı kumandası göndericisi donanımı pabucu sigortası kornası pusulası çıpası zinciri ırgatı usturmaçası ocağı fırını lavabosu musluğu duşu camı cilası perdesi tepsisi beki elemanı çerçevesi köprüsü teli başı düğmesi ucu pulu tüneli monitörü kulbu tutucusu ızgarası çıtçıtı silindiri giderici havalandırması yemi platformu desteği tabağı portu müşiri dürbünü aleti topuzu puarı sapı mekanizması basamağı ' +
    'mandalı ıskarmozu pervanesi kamışı bidonu tutacağı kamerası mafsalı kaldıracı rayı kolu kumaşı').split(' ')
);

/** Bilinen sözcüğün çoğulu → tekili: "makaralar" → makara, "fenerleri" → feneri, "makaraları" → makarası. */
function tekil(w) {
  const m = /^(.{2,}?)l[ae]r([ıi])?$/u.exec(w);
  if (!m || BARE.has(w) || POSS.has(w)) return w;
  if (!m[2]) return BARE.has(m[1]) ? m[1] : w;
  const h = HARMONY[[...m[1]].filter((c) => VOWELS.includes(c)).at(-1)] || 'i';
  return [m[1] + h, `${m[1]}s${h}`].find((x) => POSS.has(x)) || w;
}

// Kendisi de tamlamanın parçası olan ön sözcükler: üçüncü sözcük de alınır ("acil durum merdiveni", "ilk yardım çantası", "su altı dürbünü").
const LINK = new Set('altı durum yardım torbası seviyesi ön döner dairesi dispenseri giriş çıkış yön görüş ayırma basınç açı koruma geçiş izolasyon çalar'.split(' '));
// Dört ve daha çok sözcüklü ya da kuralla bulunamayan türler.
const FULL = ['denizden adam kurtarma sistemi', 'yeke uzatma mafsalı', 'yeke uzatma tutucusu', 'balık bulucu seçim anahtarı', 'pis su çıkış ağzı', 'pis su ağzı', 'yakıt çalınmasını önleme aparatı', 'düşük voltaj ayırma şalteri', 'can salı montaj braketi', 'şişme can yeleği', 'su altı el feneri', 'çıpa kurtarma kancası', 'su boşaltma tapası'];
// Virgülle bölünen ama tek ürün adı olan başlıklar.
const PHRASE = [[/halat, ağ ve yosun kesici/iu, 'halat kesici']];

/**
 * Başlıktan ürün türü: "Paslanmaz çelik halat kesici, 6 mm" → "halat kesici". turler: alt grubun bilinen türü. marka: metinde ayrıca yazıldığı için türe girmez. Emin olunamazsa null
 * (metinde "ürün" denir); yanlış tür yazmaktansa genel söz tercih edilir.
 */
export function baslikTuru(title, turler = [], marka = '') {
  const phrase = PHRASE.find(([re]) => re.test(String(title || '')));
  if (phrase) return phrase[1];
  // Baş bölüm: virgül, nokta, parantez ya da tireden öncesi; "… için X" yazımında X.
  const parts = String(title || '').split(/,|(?<=\p{L}{3})\.\s|\s[-–(]|\s\(/u).map((x) => x.trim()).filter(Boolean);
  // "Eno - 55036 Tutacak düğmesi": baş bölüm yalnız markaysa sonraki bölüm alınır.
  let head = (parts.length > 1 && marka && low(parts[0]) === low(marka) ? parts[1] : parts[0]) || '';
  if (/ için /iu.test(head)) head = head.split(/ için /iu).at(-1);
  // Sondaki parça kodu tür değildir ("Impeller 17255-0003-P").
  head = head.replace(/(?:\s+[\p{Lu}\d./-]*\d[\p{Lu}\d./-]*)+$/u, '').replace(/\s+/g, ' ').trim();
  const h = low(head);
  for (const t of [...turler, ...FULL].sort((a, b) => b.length - a.length)) if (h === low(t) || h.endsWith(` ${low(t)}`)) return t;
  const words = head.split(' ');
  const last = tekil(low(words.at(-1)));
  if (BARE.has(last)) return last === 't-top' ? 'T-Top' : last;
  const prev = words.at(-2);
  // "hararet göstergesi sensörü": önceki sözcük de tamlanansa bir önceki alınır.
  if (POSS.has(last) && prev && POSS.has(low(prev))) return words.length > 2 && /^\p{L}\p{Ll}+$/u.test(words.at(-3)) ? `${low(words.at(-3))} ${low(prev)} ${last}` : null;
  if (POSS.has(last) && /^(?:ve|veya|ile)$/iu.test(prev || '')) return null;
  if (POSS.has(last) && /^(?:Türk|Amerikan|İngiliz)$/iu.test(prev || '')) return `${prev[0].toLocaleUpperCase('tr-TR')}${prev.slice(1)} ${last}`;
  const third = words.at(-3);
  if (POSS.has(last) && LINK.has(low(prev)) && third && /^\p{L}\p{Ll}+$/u.test(third) && !low(marka).split(' ').includes(low(third)) && !/^(?:ve|veya|ile|marine|marin|plastik|universal|vetus)$/iu.test(third)) return `${low(third)} ${low(prev)} ${last}`;
  if (POSS.has(last) && prev && /^\p{L}\p{Ll}+$/u.test(prev)) return `${low(prev)} ${last}`;
  if (POSS.has(last) && prev && /^(VHF|GPS|LED|NMEA|AIS)$/.test(prev)) return `${prev} ${last}`;
  return null;
}
