// "Birlikte alınabilecekler": ürüne gerçekten uyan batarya, şarj cihazı ve çanta. Kurallar aksesuarın kendi "Uyumlu model" bilgisinden yazılmıştır
// (sualtiscooter.com kataloğu, 2026-12-24); listede olmayan model için öneri yapılmaz. Saf modül: ürün kodu döndürür, stok ve fiyat sayfada okunur.
//  Spirit 1.0 Evo: şarj cihazları yalnız "Spirit 1.0 Plus bataryası" için listelendiğinden önerilmez.
//  Spirit 1, Spirit 2, eLite, Navy: katalogda onlar için aksesuar yok (çanta ve batarya farklıdır).
//  Asiwo Manta S: yedek akünün uyumu üretici etiketinden teyit ister, önerilmez.
const RULES = [
  { brand: 'sublue', model: /navbow/, skus: ['SACnavydk25'] },
  { brand: 'sublue', model: /vapor/, skus: ['VAPOR-YEDEK'] },
  { brand: 'sublue', model: /whiteshark mix ?(pro)?( |$)/, skus: ['SACMps05'] },
  { brand: 'asiwo', model: /manta(?! ?(s|2)( |,|$))/, skus: ['asiwo-manta-yedek'] },
  { brand: 'epropulsion', model: /spirit 1\.0 plus/, skus: ['SACybat20', 'SACst14', 'SAC12v21', 'SACsolar15', 'SACcanta24'] },
  { brand: 'epropulsion', model: /spirit 1\.0 evo/, skus: ['SACybat20', 'SACcanta24'] },
];
const norm = (s) => String(s ?? '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();

/** Ürünle birlikte alınabilecek aksesuarların ürün kodları (öneri sırasıyla); güvenilir kural yoksa boş dizi. */
export function togetherSkus(p) {
  if (!p || p.subgroup === 'batarya-aksesuar') return []; // aksesuarın kendi sayfası
  const [brand, name] = [norm(p.brand), norm(p.name)];
  if (/yedek (akü|batarya)/.test(name)) return []; // yedek aküsü pakette olan set
  return RULES.find((r) => r.brand === brand && r.model.test(name))?.skus || [];
}
