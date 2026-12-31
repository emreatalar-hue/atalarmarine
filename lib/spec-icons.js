// Teknik özellik simgeleri: kendi çizimimiz, 24×24 çizgi seti. d: lacivert çizgi (currentColor), a: turuncu vurgu çizgisi, t: simge içi yazı.
// Bileşen: components/SpecIcon.js. Saf modül (testlerde JSX'siz yüklenir).
export const ICONS = Object.freeze({
  genel: { d: 'M4 6h2M4 12h2M4 18h2M10 6h10M10 18h10', a: 'M10 12h10' },
  guc: { d: 'M12 3a9 9 0 1 0 9 9', a: 'M14.5 2 9 13h6l-2.5 9' },
  motor: { d: 'M6 9h9l3 3v6H8l-2-2v-3H3M3 10.5v5M18 14h3M21 12v5', a: 'M8 5h6M11 5v4' },
  zaman: { d: 'M7 3h10v7H7zM7 6h10M12 10v5', a: 'M12 15a3 3 0 1 0 .01 0' },
  silindir: { d: 'M5 6c0-1.7 3-3 7-3s7 1.3 7 3-3 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3 3 7 3s7-1.3 7-3V6', a: 'M5 12c0 1.7 3 3 7 3s7-1.3 7-3' },
  agirlik: { d: 'M7 8h10l3.5 13h-17zM9 5.5a3 3 0 1 1 6 0c0 1-.4 1.9-1 2.5h-4c-.6-.6-1-1.5-1-2.5z', t: 'kg' },
  hiz: { d: 'M4.5 18a9 9 0 1 1 15 0M3 12h2M12 4v2M19 12h2', a: 'M12 14l4-5M11 14.5a1 1 0 1 0 2 0 1 1 0 0 0-2 0' },
  derinlik: { d: 'M2 5c2-2 3-2 5 0s3 2 5 0 3-2 5 0 3 2 5 0M5 21h14', a: 'M12 9v9M8.5 14.5 12 18l3.5-3.5' },
  sure: { d: 'M12 3a9 9 0 1 0 .01 0', a: 'M12 7v5.5l3.5 2' },
  batarya: { d: 'M2.5 7.5h16v9h-16zM21.5 10.5v3', a: 'M6 10.5v3M9.5 10.5v3M13 10.5v3' },
  volt: { d: 'M12 3a9 9 0 1 0 .01 0', a: 'M8.5 8l3.5 8 3.5-8' },
  amper: { d: 'M12 3a9 9 0 1 0 .01 0', a: 'M8.5 16 12 8l3.5 8M9.8 13.3h4.4' },
  watt: { d: 'M12 3a9 9 0 1 0 .01 0', a: 'M7 9l2.5 7L12 9.5l2.5 6.5L17 9' },
  boy: { d: 'M2 8.5h20v7H2zM6 8.5v3M10 8.5v4M14 8.5v3M18 8.5v4', a: 'M4 19.5h16M6 17.5l-2 2 2 2M18 17.5l2 2-2 2' },
  en: { d: 'M4 3v18M20 3v18', a: 'M7 12h10M9.5 9.5 7 12l2.5 2.5M14.5 9.5 17 12l-2.5 2.5' },
  yukseklik: { d: 'M3 4h18M3 20h18', a: 'M12 7v10M9.5 9.5 12 7l2.5 2.5M9.5 14.5 12 17l2.5-2.5' },
  cap: { d: 'M12 4a8 8 0 1 0 .01 0', a: 'M4 20 20 4' },
  olcu: { d: 'M3 21V8h13v13zM3 8l5-5h13l-5 5M21 3v13l-5 5', a: 'M6 17.5h7' },
  renk: { d: 'M12 3a9 9 0 0 0 0 18c1.6 0 2-1 1.6-2.2-.5-1.6.4-2.8 2.1-2.8H18c1.8 0 3-1.3 3-3.5C21 7 17 3 12 3z', a: 'M8 9.5h.01M12 7h.01M16 9.5h.01M7 14h.01' },
  malzeme: { d: 'M12 3l9 4.5-9 4.5-9-4.5zM3 16.5l9 4.5 9-4.5', a: 'M3 12l9 4.5 9-4.5' },
  yakit: { d: 'M4 21V4h9v17M2.5 21h12M13 11h2.5v6a1.7 1.7 0 0 0 3.5 0V8.5L16 5.5', a: 'M6.5 7h4v3.5h-4z' },
  kumanda: { d: 'M5 21v-3h14v3zM12 18v-7', a: 'M12 4a3.5 3.5 0 1 0 .01 0' },
  mars: { d: 'M7.5 11a4.5 4.5 0 1 0 .01 0M7.5 15.5h.01', a: 'M11 12.5 20 3.5M16 7.5l3 3M18.5 5l2 2' },
  saft: { d: 'M6 3h9l2 5H6zM9 8h5v9H9zM6.5 17h10v2.5h-10', a: 'M20.5 8v11.5M18.8 9.7l1.7-1.7 1.7 1.7M18.8 17.8l1.7 1.7 1.7-1.7' },
  disli: { d: 'M12 6.5a5.5 5.5 0 1 0 .01 0M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M18.4 5.6l-2.5 2.5M8.1 15.9l-2.5 2.5', a: 'M12 10.3a1.7 1.7 0 1 0 .01 0' },
  pervane: { d: 'M12 10c-3-2.5-3-7 0-7s3 4.5 0 7M13.7 13c3.7-1.3 7.6 1 6.1 3.6s-5.4.3-6.1-3.6M10.3 13c-.7 3.9-4.6 6.2-6.1 3.6s2.4-4.9 6.1-3.6', a: 'M12 10.3a1.7 1.7 0 1 0 .01 0' },
  devir: { d: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v4.5h-4.5', a: 'M12 12l3-3M12 10.8a1.2 1.2 0 1 0 .01 0' },
  kisi: { d: 'M9 4.5a3 3 0 1 0 .01 0M3 20c0-4 2.5-6.5 6-6.5s6 2.5 6 6.5', a: 'M16 5a2.7 2.7 0 0 1 0 5.4M17.5 14c2.3.7 3.7 2.9 3.7 6' },
  beden: { d: 'M8 3.5 3 6.5l2 4.5 2-1v10.5h10V10l2 1 2-4.5-5-3c-.8 1.8-2.2 2.7-4 2.7S8.8 5.3 8 3.5z', a: 'M10 14h4' },
  hacim: { d: 'M6 3h12M7 3v18h10V3', a: 'M7 12c1.7-1.5 3.3-1.5 5 0s3.3 1.5 5 0M14 16.5h3M14 7.5h3' },
  debi: { d: 'M3 7h9a5 5 0 0 1 5 5v1M3 12h8a1 1 0 0 1 1 1M10.5 13h8', a: 'M14.5 16.5c-1.3 1.8-2 2.8-2 3.7a2 2 0 0 0 4 0c0-.9-.7-1.9-2-3.7z' },
  basma: { d: 'M4 21V11h6v10zM10 17h4V5', a: 'M11 8l3-3 3 3M18 21h3M18 3h3' },
  ekran: { d: 'M3 4h18v12H3zM9 20h6M12 16v4', a: 'M6.5 12l3-3 2.5 2 5-4' },
  baglanti: { d: 'M8 3v5M16 3v5M5 8h14v3a7 7 0 0 1-14 0z', a: 'M12 18v4' },
  yuk: { d: 'M12 3a2 2 0 1 0 .01 0M12 7v5', a: 'M12 12c3 0 4.5 1.8 4.5 4a4.5 4.5 0 0 1-9 0' },
  halat: { d: 'M4 20c4 0 4-5 8-5s4-5 8-5M4 14c4 0 4-5 8-5s4-5 8-5', a: 'M8 12.5l1.5 5M13 9l1.5 5.5' },
  isik: { d: 'M9 17.5h6M10 21h4M8.5 14.5a6 6 0 1 1 7 0c-.5.5-.5 1.5-.5 3H9c0-1.5 0-2.5-.5-3z', a: 'M12 14v-3.5M10 9.5l2 1 2-1' },
  sigorta: { d: 'M2 12h4M18 12h4M6 8h12v8H6z', a: 'M8.5 12c1.2-2 2.3-2 3.5 0s2.3 2 3.5 0' },
  koruma: { d: 'M12 3l8 3v5.5c0 4.6-3.2 8-8 9.5-4.8-1.5-8-4.9-8-9.5V6z', a: 'M8.5 12l2.5 2.5 4.5-5' },
  model: { d: 'M3 12V4h8l10 10-7.5 7.5z', a: 'M7.3 6.8a1.2 1.2 0 1 0 .01 0' },
  paket: { d: 'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9', a: 'M7.5 5.2l9 4.6v3.7' },
  tekne: { d: 'M3 14h18l-3 5H6zM11 14V3L5 11h6M14 11V6l4 5z', a: 'M2 22c2-1.3 3.3-1.3 5 0 1.7-1.3 3.3-1.3 5 0 1.7-1.3 3.3-1.3 5 0 1.7-1.3 3-1.3 5 0' },
  taban: { d: 'M3 8c0 6 4 9 9 11 5-2 9-5 9-11', a: 'M3 8h18M7 11.5h10' },
  kitap: { d: 'M12 6c-2.5-2-5.5-2-9-1.5V19c3.5-.5 6.5-.5 9 1.5 2.5-2 5.5-2 9-1.5V4.5C17.5 4 14.5 4 12 6zM12 6v14.5', a: 'M6 9h3M6 12.5h3' },
  sicaklik: { d: 'M9.5 13.5V5.5a2.5 2.5 0 0 1 5 0v8a4.5 4.5 0 1 1-5 0z', a: 'M12 9v7.5M17.5 5h3M17.5 9h3' },
  frekans: { d: 'M12 11v10M8 21h8', a: 'M8.5 11.5a5 5 0 0 1 0-6M15.5 5.5a5 5 0 0 1 0 6M5.5 14a9 9 0 0 1 0-11M18.5 3a9 9 0 0 1 0 11' },
  uyum: { d: 'M4 9h4a2.2 2.2 0 1 1 4 0h4v4a2.2 2.2 0 1 1 0 4v4H4z', a: 'M7 15.5l2 2 4-4.5' },
  takvim: { d: 'M4 5.5h16V20H4zM8 3v5M16 3v5', a: 'M4 10.5h16M8 14.5h3' },
  olta: { d: 'M4 21 18 4c2-1.5 3 .5 2.5 2.5V14', a: 'M20.5 14v2.5a2.3 2.3 0 0 1-4.6 0' },
});

// Özellik adı → simge. Sıra önemlidir: önce özel, sonra genel adlar.
const RULES = [
  [/verim(?!li)/, 'guc'],
  [/ağırlı|gramaj|^kg$/, 'agirlik'], [/alternatör/, 'volt'], [/kompresyon/, 'silindir'],
  [/baskı|basma/, 'basma'], [/devir|rpm|dönüş/, 'devir'], [/dişli|oranı|\bdiş\b/, 'disli'], [/şaft/, 'saft'], [/pervane|pitch|kanat|hatve/, 'pervane'],
  [/silindir hacmi|motor hacmi|silindir|strok/, 'silindir'], [/yakıt|enerji/, 'yakit'], [/marş|çalıştırma/, 'mars'], [/kumanda|kontrol|dümen/, 'kumanda'],
  [/uygun tekne|tekne boyu/, 'tekne'], [/^uygun kişi|kişi|kullanıcı|yaş/, 'kisi'], [/uygun|uyum|jeneratör|^_$/, 'uyum'],
  [/batarya|akü|pil/, 'batarya'], [/volt|gerilim|polarite/, 'volt'], [/amper|akım/, 'amper'], [/sigorta/, 'sigorta'], [/watt|güç tüketimi/, 'watt'],
  [/led|ışık|lümen|ampul/, 'isik'], [/motor tipi|zaman/, 'zaman'], [/güç|gücü|itme/, 'guc'], [/^motor/, 'motor'],
  [/hız/, 'hiz'], [/derinlik/, 'derinlik'], [/süre|zaman/, 'sure'], [/kırılma|kopma|yük|çeker|çekme|taşıma/, 'yuk'],
  [/debi|akış|m³|l\/saat|galon|tüketim/, 'debi'], [/hacim|litre|kapasite/, 'hacim'],
  [/halat|zincir|kavaleta|ip$/, 'halat'], [/iğne|misina|olta/, 'olta'], [/beden|baş çevresi|numara/, 'beden'], [/renk|finisyon/, 'renk'],
  [/taban|zemin/, 'taban'], [/malzeme|materyal|yapı|kumaş|gövde|kasa|çerçeve|çanak|tutamak/, 'malzeme'], [/ekran|kadran/, 'ekran'],
  [/^(giriş|çıkış) (çapı|ağzı|hortumu)|^egzoz çıkışı|^havalandırma girişi/, 'cap'],
  [/bağlantı|giriş|çıkış|konnektör|kablo/, 'baglanti'], [/frekans|swr|anten|gps/, 'frekans'], [/sıcaklık|btu/, 'sicaklik'],
  [/güvenlik|koruma|sınıf|sertifika|garanti|su geçirmez/, 'koruma'], [/sayfa|^dil$|kapak|basım|yazar|yayın/, 'kitap'], [/yıl|tarih/, 'takvim'],
  [/paket|ambalaj|içerik|içeriği|adet|parça/, 'paket'], [/ø|çap/, 'cap'], [/^en( |$)|genişlik|eni/, 'en'], [/yükseklik|^h( |$)/, 'yukseklik'],
  [/boy|uzunluk|mesafe|^l( |$)|^mt$/, 'boy'], [/ebat|ölçü|boyut|kalınlık|^[a-k]( |$)/, 'olcu'], [/model|tip|tür|seri/, 'model'],
];
const memo = new Map();
/** Özellik adının simge anahtarı (her zaman ICONS içinde; eşleşme yoksa 'genel'). Kapasite / enerji değeri Ah ya da Wh ise pil simgesi. */
export function specIconFor(attrName, value = '') {
  if (/kapasite|enerji/i.test(attrName) && /\d ?k?(ah|wh)\b/i.test(value)) return 'batarya';
  const k = String(attrName ?? '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
  if (!memo.has(k)) {
    if (memo.size > 2000) memo.clear();
    memo.set(k, RULES.find(([re]) => re.test(k))?.[1] || 'genel');
  }
  return memo.get(k);
}
