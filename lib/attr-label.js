// Kaynaktaki kısaltılmış özellik adlarının ekranda okunur biçimi (veri değişmez): "Ø (mm)" → "Çap (mm)".
const FIXED = { _: 'Uyumluluk', Mt: 'Uzunluk', Kg: 'Ağırlık', 'Ø inch / mm': 'Çap (inç / mm)', 'Ø x Pitch': 'Çap x hatve', 'Ø D': 'Çap (D)', 'Ø D (mm)': 'Çap D (mm)' };
export const attrLabel = (k) =>
  FIXED[k] ||
  String(k ?? '')
    .replace(/Kg@100 ?m/i, 'kg / 100 m')
    .replace(/^(İç|Dış) Ø/, '$1 çap')
    .replace(/^Diş Ø/, 'Diş çapı')
    .replace(/^Ø(?= |$)/, 'Çap')
    .replace(/ Ø(?= |$)/g, ' çapı');
