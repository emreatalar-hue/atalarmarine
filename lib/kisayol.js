// Ana sayfadaki yuvarlak kategori kısayolları (Emre'nin isteği, 2027-01-02): "Elektrikli motor" ve "Su altı scooterı" sabittir, aralarındaki
// dört yer 30 günde bir tamamen değişir. Takım İstanbul gününden hesaplanır; zamanlanmış iş ya da yayın gerekmez. Yedi takım bitince başa döner.
// Kısayol: [görsel (public/ana/<görsel>-320.webp), ad, adres (/kategori/<kategori>[/<alt kategori>])].
import { istanbulDay } from './ship-date.js';

export const BASLANGIC = '2027-01-02'; // ilk takımın ilk günü
export const SURE_GUN = 30;

const SABIT = Object.freeze({
  elektrikli: ['tur-elektrikli', 'Elektrikli motor', 'deniz-motoru/elektrikli'],
  scooter: ['tur-scooter', 'Su altı scooterı', 'su-alti-scooter'],
});
const k = (slug, ad) => [`set-${slug}`, ad, slug];
// Her takımda farklı bölümlerden dört kategori; su sporu ve bot ilk yıl yaz aylarına denk gelir (döngü 210 gün, sonraki yıllarda kayar).
/** Stoku ayrıca sorulması gereken alt kategori adresleri. */
export const ALT_ADRESLER = () => TAKIMLAR.flat().map((x) => x[2]).filter((u) => u.includes('/'));
export const TAKIMLAR = Object.freeze([
  [k('tekne-elektronik', 'Elektronik'), k('tekne-demirleme-rihtim', 'Demirleme'), k('tekne-guvenlik', 'Güvenlik'), k('tekne-kabin', 'Kabin')],
  [k('tekne-boya-bakim', 'Boya ve bakım'), k('tekne-elektrik', 'Elektrik'), k('tekne-dumen-kumanda', 'Dümen'), k('aku-gunes-enerjisi', 'Akü ve güneş')],
  [k('tekne-guverte', 'Güverte'), k('tekne-motor-aksami', 'Motor aksamı'), k('tekne-sintine', 'Sintine'), k('tekne-balikcilik', 'Balıkçılık')],
  [k('tekne-yelken', 'Yelken'), k('tekne-navigasyon', 'Navigasyon'), k('tekne-tatli-su', 'Tatlı su'), k('tekne-jenerator', 'Jeneratör')],
  [['tur-bot', 'Şişme bot', 'sisme-bot'], k('tekne-giyim', 'Giyim'), k('tekne-yakit-sistemi', 'Yakıt sistemi'), k('tekne-havalandirma', 'Havalandırma')],
  [['tur-ringo', 'Ringo', 'tekne-su-sporu/ringo'], ['tur-benzinli', 'Benzinli motor', 'deniz-motoru/benzinli'], k('tekne-bas-pervanesi', 'Baş pervanesi'), k('tekne-romork', 'Römork')],
  [['tur-sup', 'Kürek sörfü', 'tekne-su-sporu/kurek-sorfu'], k('tekne-pis-su', 'Pis su'), k('tekne-hediyelik', 'Hediyelik'), k('tekne-kitap', 'Kitap')],
]);

/** O gün geçerli takımın sırası (0 … TAKIMLAR.length - 1). now: Date. */
export function takimSirasi(now = new Date()) {
  const n = Math.floor((istanbulDay(now).getTime() - Date.parse(`${BASLANGIC}T00:00:00Z`)) / 86_400_000 / SURE_GUN);
  return ((n % TAKIMLAR.length) + TAKIMLAR.length) % TAKIMLAR.length;
}

/**
 * Gösterilecek altı kısayol: 2. sırada elektrikli motor, 6. sırada su altı scooterı, kalanı o dönemin takımı.
 * varMi(adres): kategoride (adreste alt kategori varsa o alt kategoride) stokta ürün var mı; sabitlerde yalnız ana kategoriye bakılır,
 * böylece elektrikli motor geçici olarak tükense de yerinde kalır. Ürünü kalmayan kategorinin yerine en son gösterilecek takımdan biri gelir.
 */
export function kisayollar(varMi, now = new Date()) {
  const i = takimSirasi(now);
  const ok = (x) => varMi(x[2]);
  const sabit = (x) => (varMi(x[2].split('/')[0]) ? [x] : []);
  const yedek = Array.from({ length: TAKIMLAR.length - 1 }, (_, n) => TAKIMLAR[(i - 2 - n + 2 * TAKIMLAR.length) % TAKIMLAR.length]).filter((t) => t !== TAKIMLAR[i]).flat().filter(ok);
  const t = TAKIMLAR[i].map((x) => (ok(x) ? x : yedek.shift())).filter(Boolean);
  return [...t.slice(0, 1), ...sabit(SABIT.elektrikli), ...t.slice(1), ...sabit(SABIT.scooter)];
}
