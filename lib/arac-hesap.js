// Hesaplama araçlarının formülleri (/araclar; Emre'nin isteği, 2027-01-02). Saf modül, tarayıcıda çalışır. Formüller blog yazılarındaki
// doğrulanmış hesaplarla aynıdır; testler yazılardaki örnekleri kullanır (test/araclar.test.mjs).
import { KG_M, ZINCIR_KG_SINIR } from './zincir.js';

const yukari = (n, adim = 1) => Math.ceil(n / adim - 1e-9) * adim;

/** Zincir boyu (kaloma): (derinlik + baş yüksekliği + gönderici payı) × kat. */
export function zincirBoyu({ derinlik, bas, gonderici = 0, kat, tekne = 0, cap = 0 }) {
  const yukseklik = derinlik + bas + gonderici;
  const boy = yukari(yukseklik * kat);
  const kg = KG_M[cap] ? Math.round(boy * KG_M[cap]) : 0;
  return { yukseklik, boy, yaricap: Math.round(boy + tekne), kg, agir: kg > ZINCIR_KG_SINIR };
}

/** Silindirik usturmaça: çap (cm) ve yanaşılan bordada adet. acik: rüzgâra açık yerde kışlama. */
export function usturmaca({ boy, acik = false, iki = false }) {
  const cap = Math.round(boy * (acik ? 2.3 : 2.1) * 10) / 10;
  const borda = Math.max(acik ? 4 : 3, Math.ceil(boy / 3.05) + (acik ? 1 : 0));
  return { cap, borda, toplam: iki ? borda * 2 : borda };
}

export const GOVDE = {
  motorlu: ['Motorlu tekne', (b, e) => b * e * 0.85],
  salma: ['Kısa salmalı yelkenli', (b, e, c) => b * (e + c) * 0.5],
  orta: ['Orta su çekimli gövde', (b, e, c) => b * (e + c) * 0.75],
};
/** Zehirli boya: boy motorlu teknede tam boy, diğerlerinde su hattı boyudur. verim: litre başına gerçek m². */
export function zehirliBoya({ tip, boy, en, cekim = 0, kat = 2, verim = 6.8, kusak = true }) {
  const yuzey = GOVDE[tip][1](boy, en, cekim);
  const toplam = yuzey * kat + (kusak ? (2 * boy + en) * 0.3 : 0);
  return { yuzey, toplam, litre: toplam / verim };
}

/** Akü: cihazlar [{ w, saat }], günlük Ah ve gereken kapasite. lityum: %80, diğerleri %50 kullanım. */
export function aku({ cihazlar, gun = 1, lityum = false, volt = 12 }) {
  const wh = cihazlar.reduce((s, c) => s + c.w * c.saat, 0);
  const gunluk = wh / volt;
  return { wh, gunluk, kapasite: gunluk * gun * (lityum ? 1.25 : 2) };
}

// Muğla, yatay düzlem, günlük ortalama ışınım (kWh/m²).
export const ISINIM = { Mart: 4.24, Nisan: 5.4, Haziran: 6.81, Ağustos: 6.05, Ekim: 3.96, Aralık: 1.88 };
export const gunesPaneli = ({ ah, ay, golge = false }) => ({ watt: yukari((ah * 12) / (ISINIM[ay] * (golge ? 0.5 : 0.75))) });

// Kesit (mm²) → sürekli akım sınırı (A): 70 °C yalıtımlı bakır kablo için temkinli değer. Makine dairesinde %75'i.
export const KESIT = [[1.5, 18], [2.5, 25], [4, 35], [6, 45], [10, 65], [16, 90], [25, 120], [35, 160], [50, 210], [70, 265], [95, 310]];
const SIGORTA = [5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 125, 150, 175, 200, 250, 300];
/** Kablo kesiti: gerilim kaybı ve akım sınırının ikisini de sağlayan en küçük kesit. mesafe: tek yön (m). Yoksa kesit null. */
export function kablo({ akim, mesafe, volt = 12, kayip = 3, makine = false }) {
  const gerek = (2 * mesafe * akim * 0.0175) / (volt * (kayip / 100));
  const k = makine ? 0.75 : 1;
  const enBuyuk = (a) => SIGORTA.filter((s) => s <= a * k).at(-1); // kabloyu koruyan en büyük sigorta; cihaz akımını da taşımalı
  const r = KESIT.find(([mm, a]) => mm >= gerek - 1e-9 && a * k >= akim * 1.25 && enBuyuk(a) >= akim);
  const enCok = Math.floor((KESIT.at(-1)[1] * k) / 1.25); // tablodaki en kalın kablonun yüzde 25 payla taşıdığı akım
  if (!r) return { gerek, kesit: null, neden: akim > enCok ? 'akim' : 'kayip', enCok };
  const dusum = (2 * mesafe * akim * 0.0175) / r[0];
  return { gerek, kesit: r[0], sinir: Math.floor(r[1] * k), sigorta: enBuyuk(r[1]), dusum, yuzde: (dusum / volt) * 100 };
}

/** "7,5" / "7.5" → 7.5; "1.500" → 1500 (binlik nokta); sınır dışı ya da sayı değilse null. */
export function sayi(v, min, max) {
  const t = String(v ?? '').trim();
  const s = (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t) ? t.replaceAll('.', '') : t).replace(',', '.');
  const n = /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  return n >= min && n <= max ? n : null;
}

/**
 * Sonuca uygun ürünler. urunler: [{ deger, tur?, price, … }] (lib/arac-urun.js). Tek tek: gereken değeri karşılayan en küçükler;
 * coklu > 1 ise daha küçük ürünün birden çok adedi de sayılır (adet alanı). Aynı markadan en çok iki.
 */
export function uygunlar(urunler, gerek, { coklu = 1, tur = null, en = 4, tavan = 2.2 } = {}) {
  const l = urunler.filter((u) => !tur || u.tur === tur).map((u) => ({ ...u, adet: Math.max(1, Math.ceil(gerek / u.deger - 1e-9)) }))
    .filter((u) => u.adet <= coklu && u.deger * u.adet <= Math.max(gerek * tavan, gerek + 5))
    .sort((a, b) => a.deger * a.adet - b.deger * b.adet || a.adet - b.adet || a.price - b.price);
  const say = {};
  return l.filter((u) => (say[u.brand] = (say[u.brand] || 0) + 1) <= 2).slice(0, en);
}
