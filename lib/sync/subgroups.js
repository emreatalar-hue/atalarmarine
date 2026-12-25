// Alt kategoriler: her vitrin grubunda ürün başlığına göre alt kategori. Sıra önemlidir; ilk tutan kural kazanır.
// Tutmayan ürünler "diger" (Diğer) alt kategorisinde kalır. Her eşitlemeden sonra tüm ürünlere yeniden uygulanır.

// Başlık sadeleştirme: Türkçe harfler ve aksanlar atılır, küçük harfe çevrilir; nokta, tire, artı ve bölü korunur (m.2, wi-fi, sfp+).
const foldTitle = (s) =>
  String(s || '')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 .,+\-/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const R = (slug, name, re) => ({ slug, name, re });
import { MARINE } from './marintek-cats.js';

export const SUBGROUPS = {
  'deniz-motoru': [
    // Aksesuar önce: "ePropulsion Spirit Batarya" motor değil. "bataryali"/"sarjli" motor başlıkları bu kurala takılmaz.
    R('trolling', 'Trolling motor', /minn ?kota|trolling|riptide|terrova|ulterra|endura/),
    R('batarya-aksesuar', 'Batarya ve aksesuar', /\b(yeke|gaz) kolu\b|^(?!.*(motoru ve batarya|motor ve batarya seti)).*(\bbatarya\b|\bbattery\b|\bsarj (aleti|cihazi|adaptoru|kablosu)|\bcharger\b|\bcanta|kumanda|aksesuar|\bpervane|propeller)/),
    R('elektrikli', 'Elektrikli tekne motoru', /^(?!.*(yuzme tahtasi)).*(elektrikli|epropulsion|torqeedo|spirit|navy|vaquita)/),
    R('benzinli', 'Benzinli ve dizel dıştan takma', /zamanli|benzinli|\d ?hp\b|\bstrok\b|distan takma|tekne motoru|bot motoru/),
  ],
  'su-alti-scooter': [
    R('batarya-aksesuar', 'Batarya ve aksesuar', /^(?!.*(\bscooter\b.*(\+|set))).*(yedek (aku|batarya)|yedek akusu|\bbatarya$|\bcanta|\baskı|aksesuar)/),
    R('yuzme-destekleyici', 'Yüzme destekleyici', /yuzme (tahtasi|destek)|hagul|swimn/),
    R('scooter', 'Su altı scooter', /scooter|navbow|mixpro|vapor|manta|goldfinder/),
  ],
  'sisme-bot': [
    R('ekipman', 'Bot ekipmanı', /pompa|kure[kg]|tamir|yapistirici|valf|tasima teker|\bteker|\bortu|kilif|oturak|golgeli[kg]|\btente|bimini|canta|iskarmoz|\byama\b/),
    R('aluminyum', 'Alüminyum tabanlı', /aluminyum/),
    R('ahsap', 'Ahşap tabanlı', /ahsap/),
    R('sisme-taban', 'Şişme tabanlı', /sisme taban|airdeck|air deck|hava taban/),
    R('katlanir', 'Katlanır tabanlı', /katlanir|cita/),
  ],
  // Alt kategori data/bati-urun.json'dan gelir (başlık kuralı yok).
  'aku-gunes-enerjisi': [
    ['lityum-aku', 'Lityum akü'], ['jel-agm-aku', 'Jel ve AGM akü'], ['gunes-paneli', 'Güneş paneli'], ['invertor', 'İnvertör'],
    ['sarj-kontrol', 'Şarj kontrol'], ['hazir-sistem', 'Hazır sistem'], ['solar-pompa', 'Solar pompa'], ['solar-aydinlatma', 'Solar aydınlatma'],
  ].map(([slug, name]) => ({ slug, name, re: null })),
};

// "Tekne ve Yat Malzemeleri" grupları: alt kategoriler marintek'in ikinci seviyesidir; başlık kuralı yoktur (re: null), ürünün alt
// kategorisini eşitleme marintek'teki yerinden yazar (lib/sync/marintek-cats.js placeMarintek).
for (const g of MARINE.groups) SUBGROUPS[g.slug] = g.subs.map((s) => ({ slug: s.slug, name: s.name, re: null }));

/** Ürünün alt kategorisi (slug). Grubun tanımı yoksa ya da hiçbir kural tutmazsa 'diger'. */
export function subgroupFor(group, name) {
  const list = SUBGROUPS[group];
  if (!list) return 'diger';
  // Çok uzun başlıklar kısaltılır (düzenli ifadelerin aşırı uzun metinde yavaşlamasına karşı).
  const t = foldTitle(String(name || '').slice(0, 300));
  for (const s of list) if (s.re && s.re.test(t)) return s.slug;
  return 'diger';
}

/**
 * Marintek yolu yanlış olan ürünlerin yeri: T-Top'lar "Şişme Bot Ekipmanları"nda durur, bot değildir → Güverte › T-Top. Diğer yerleşimler
 * marintek'teki gibidir.
 */
export function placeByName(place, name) {
  return place.group === 'sisme-bot' && /\bt-?top\b/.test(foldTitle(name)) ? { ...place, group: 'tekne-guverte', subgroup: 't-top' } : place;
}

/** Alt kategori adı (slug → görünen ad). */
export function subgroupName(group, slug) {
  if (slug === 'diger') return 'Diğer';
  return SUBGROUPS[group]?.find((s) => s.slug === slug)?.name || null;
}
