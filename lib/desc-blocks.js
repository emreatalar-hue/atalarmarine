// Ürün açıklamasını sayfa bloklarına böler. Açıklama kayıt sırasında temizlenmiş HTML'dir (h2 ve h3 iç içe olmaz); yalnız <h2> sınırlarından
// kesilir. Saf modül.
const textOf = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** → [{ title, html }]: ilk öğe başlıksız giriş olabilir. Boş bölümler atılır. */
export function descBlocks(html) {
  const parts = String(html || '').split(/<h2\b[^>]*>([\s\S]*?)<\/h2\s*>/i);
  const out = [];
  if (textOf(parts[0])) out.push({ title: '', html: parts[0] });
  for (let i = 1; i < parts.length; i += 2) {
    const title = textOf(parts[i]);
    const body = parts[i + 1] || '';
    if (title && textOf(body)) out.push({ title, html: body });
    else if (textOf(body)) out.push({ title: '', html: body });
  }
  return out;
}
