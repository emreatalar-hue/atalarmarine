// Ana sayfadaki yuvarlak kategori kısayolları (Emre'nin isteği, 2027-01-02): "Elektrikli motor" ve "Su altı scooterı" sabittir, aralarındaki
// dört yer 30 günde bir tamamen değişir. Takım İstanbul gününden hesaplanır; zamanlanmış iş ya da yayın gerekmez. Yedi takım bitince başa döner.
// Kısayol: [görsel (public/ana/<görsel>-320.webp), ad, adres (/kategori/…), gereken kategori].
import { istanbulDay } from './ship-date.js';

export const BASLANGIC = '2027-01-02'; // ilk takımın ilk günü
export const SURE_GUN = 30;

const SABIT = Object.freeze({
  elektrikli: ['tur-elektrikli', 'Elektrikli motor', 'deniz-motoru/elektrikli', 'deniz-motoru'],
  scooter: ['tur-scooter', 'Su altı scooterı', 'su-alti-scooter', 'su-alti-scooter'],
});
const k = (slug, ad) => [`set-${slug}`, ad, slug, slug];
// Her takımda farklı bölümlerden dört kategori; su sporu ve bot yaz aylarına denk gelir.
export const TAKIMLAR = Object.freeze([
  [k('tekne-elektronik', 'Elektronik'), k('tekne-demirleme-rihtim', 'Demirleme'), k('tekne-guvenlik', 'Güvenlik'), k('tekne-kabin', 'Kabin')],
  [k('tekne-boya-bakim', 'Boya ve bakım'), k('tekne-elektrik', 'Elektrik'), k('tekne-dumen-kumanda', 'Dümen'), k('aku-gunes-enerjisi', 'Akü ve güneş')],
  [k('tekne-guverte', 'Güverte'), k('tekne-motor-aksami', 'Motor aksamı'), k('tekne-sintine', 'Sintine'), k('tekne-balikcilik', 'Balıkçılık')],
  [k('tekne-yelken', 'Yelken'), k('tekne-navigasyon', 'Navigasyon'), k('tekne-tatli-su', 'Tatlı su'), k('tekne-jenerator', 'Jeneratör')],
  [['tur-bot', 'Şişme bot', 'sisme-bot', 'sisme-bot'], k('tekne-giyim', 'Giyim'), k('tekne-yakit-sistemi', 'Yakıt sistemi'), k('tekne-havalandirma', 'Havalandırma')],
  [['tur-ringo', 'Ringo', 'tekne-su-sporu/ringo', 'tekne-su-sporu'], ['tur-benzinli', 'Benzinli motor', 'deniz-motoru/benzinli', 'deniz-motoru'], k('tekne-bas-pervanesi', 'Baş pervanesi'), k('tekne-romork', 'Römork')],
  [['tur-sup', 'Kürek sörfü', 'tekne-su-sporu/kurek-sorfu', 'tekne-su-sporu'], k('tekne-pis-su', 'Pis su'), k('tekne-hediyelik', 'Hediyelik'), k('tekne-minn-kota-aksesuar', 'Minn Kota')],
]);

/** O gün geçerli takımın sırası (0 … TAKIMLAR.length - 1). now: Date. */
export function takimSirasi(now = new Date()) {
  const n = Math.floor((istanbulDay(now).getTime() - Date.parse(`${BASLANGIC}T00:00:00Z`)) / 86_400_000 / SURE_GUN);
  return ((n % TAKIMLAR.length) + TAKIMLAR.length) % TAKIMLAR.length;
}

/**
 * Gösterilecek altı kısayol: 2. sırada elektrikli motor, 6. sırada su altı scooterı, kalanı o dönemin takımı.
 * varMi(slug): kategoride stokta ürün var mı. Ürünü kalmayan kategorinin yerine en son gösterilecek takımdan biri gelir.
 */
export function kisayollar(varMi, now = new Date()) {
  const i = takimSirasi(now);
  const ok = (x) => varMi(x[3]);
  const yedek = Array.from({ length: TAKIMLAR.length - 1 }, (_, n) => TAKIMLAR[(i - 2 - n + 2 * TAKIMLAR.length) % TAKIMLAR.length]).filter((t) => t !== TAKIMLAR[i]).flat().filter(ok);
  const t = TAKIMLAR[i].map((x) => (ok(x) ? x : yedek.shift())).filter(Boolean);
  return [t[0], SABIT.elektrikli, ...t.slice(1), SABIT.scooter].filter((x) => x && ok(x));
}
