// Üst menü: birbiriyle ilgili kategoriler denizcinin aradığı ana başlıklar altında toplanır. Her kategori yalnızca bir başlıkta yer
// alır; burada olmayan bir kategori (ileride eklenirse) "Diğer" başlığına düşer. Grup adresleri: lib/sync/marintek-cats.js MARINE_GROUPS
// ve marintek dışı kaynakların üç grubu (DENIZ_GROUPS).
export const DENIZ_GROUPS = ['su-alti-scooter', 'deniz-motoru', 'sisme-bot'];

export const DEPARTMENTS = [
  { key: 'motor', name: 'Motorlar', groups: ['deniz-motoru', 'tekne-motor-aksami', 'tekne-dumen-kumanda', 'tekne-yakit-sistemi', 'tekne-bas-pervanesi', 'tekne-vetus-motor', 'tekne-minn-kota-aksesuar'] },
  { key: 'bot', name: 'Bot ve Su Sporu', groups: ['sisme-bot', 'su-alti-scooter', 'tekne-su-sporu', 'tekne-romork'] },
  { key: 'elektronik', name: 'Elektrik ve Elektronik', groups: ['tekne-elektronik', 'tekne-navigasyon', 'tekne-elektrik', 'aku-gunes-enerjisi', 'tekne-jenerator'] },
  { key: 'guverte', name: 'Güverte ve Demirleme', groups: ['tekne-guverte', 'tekne-demirleme-rihtim', 'tekne-yelken', 'tekne-havalandirma', 'tekne-cayro-dengeleyici'] },
  { key: 'kabin', name: 'Kabin ve Tesisat', groups: ['tekne-kabin', 'tekne-tatli-su', 'tekne-su-yapici', 'tekne-sintine', 'tekne-pis-su'] },
  { key: 'bakim', name: 'Bakım', groups: ['tekne-boya-bakim'] },
  { key: 'guvenlik', name: 'Güvenlik ve Giyim', groups: ['tekne-guvenlik', 'tekne-giyim'] },
  { key: 'balik', name: 'Balıkçılık ve Hobi', groups: ['tekne-balikcilik', 'tekne-hobi', 'tekne-hediyelik', 'tekne-kitap', 'tekne-diger'] },
];

/** Üst başlıkta tek başına duran kategoriler: menüde alt kategorileri listelenir (menuGroups bunların alt kategorilerini de okur). */
export const SOLO_GROUPS = DEPARTMENTS.filter((d) => d.groups.length === 1).map((d) => d.groups[0]);

/**
 * Menüde gösterilen başlıklar: [{ key, name, n, items: [{ key, href, name, n }] }]. Tek kategorili başlıkta (ör. Bakım) kategori yerine
 * alt kategorileri, en üstte "Tümü" ile listelenir; alt kategorisi yoksa başlık doğrudan kategoriye gider (items tek öğe).
 */
export function menuDepartments(cats) {
  return toDepartments(cats).map((d) => {
    const n = d.items.reduce((s, c) => s + (Number(c.n) || 0), 0);
    const [c] = d.items;
    if (d.items.length === 1 && c.subs?.length > 1) {
      const base = `/kategori/${c.slug}`;
      return { key: d.key, name: d.name, n, items: [{ key: 'tumu', href: base, name: 'Tümü', n: c.n }, ...c.subs.map((s) => ({ key: s.slug, href: `${base}/${s.slug}`, name: s.name, n: s.n }))] };
    }
    return { key: d.key, name: d.name, n, items: d.items.map((x) => ({ key: x.slug, href: `/kategori/${x.slug}`, name: x.name, n: x.n })) };
  });
}

/** Kategori listesini ({ slug, name, n }) başlıklara böler; boş başlıklar atılır. */
export function toDepartments(cats) {
  const by = new Map(cats.map((c) => [c.slug, c]));
  const used = new Set();
  const out = [];
  for (const d of DEPARTMENTS) {
    const items = d.groups.map((g) => by.get(g)).filter(Boolean);
    items.forEach((c) => used.add(c.slug));
    if (items.length) out.push({ key: d.key, name: d.name, items });
  }
  const rest = cats.filter((c) => !used.has(c.slug));
  if (rest.length) out.push({ key: 'diger', name: 'Diğer', items: rest });
  return out;
}
