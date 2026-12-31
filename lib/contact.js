// İletişim bağlantıları: telefon (tel:) ve WhatsApp (wa.me) adresleri.
export const telHref = (n) => `tel:${String(n || '').replace(/[^\d+]/g, '')}`;
export const waHref = (n, text = '') => {
  let digits = String(n || '').replace(/\D/g, '');
  // wa.me ülke kodu ister: yurt içi yazımı (0532…, 532…) 90 ile başlat.
  if (/^0\d{10}$/.test(digits)) digits = '9' + digits;
  else if (/^5\d{9}$/.test(digits)) digits = '90' + digits;
  return digits ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '';
};
/** Adres için Google Haritalar arama bağlantısı (gömülü harita yok: İçerik Güvenlik Politikası frame-src 'none'). */
export const mapsHref = (address) => {
  const q = String(address || '').replace(/\s+/g, ' ').trim();
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(/türkiye/i.test(q) ? q : `${q}, Türkiye`)}` : '';
};
/**
 * Adresin okunur satırları: "Mahalle, sokak" / "No ve bina" / "İlçe / İl". "Bayraklı / İzmir" satır sonunda bölünmez.
 * Tanınmayan biçimde virgülden önceki ve sonraki bölüm olduğu gibi kalır.
 */
export function addressLines(address) {
  const s = String(address || '').replace(/\s+/g, ' ').trim();
  if (!s) return [];
  const i = s.lastIndexOf(',');
  const place = i > 0 && /\//.test(s.slice(i)) ? s.slice(i + 1).trim() : '';
  const street = place ? s.slice(0, i).trim() : s;
  const no = street.search(/ No ?:/i);
  const rows = no > 0 ? [street.slice(0, no).replace(/,$/, ''), street.slice(no + 1)] : [street];
  return [...rows.map((r) => r.replace(/(No ?:) ?/i, '$1\u00a0')), ...(place ? [place.replace(/ ?\/ ?/g, '\u00a0/\u00a0')] : [])];
}

/** WhatsApp'ta hazır gelen mesaj (Emre'nin kararı, 2026-12-31): "Merhaba Atalar Marine ekibi! … hakkında bilgi alabilir miyim?" */
export const WA_HELLO = 'Merhaba Atalar Marine ekibi!';
export const waAsk = (topic) => `${WA_HELLO} ${topic} hakkında bilgi alabilir miyim?`;
