// Logosu olan markalar: public/ana/marka/<marka anahtarı>.webp (440×200, eskiler 220×100, beyaz zemin; kaynaklar tasarim/marka-logolari.md). Anahtar: lib/rows.js
// logoKey (boşluk yerine tire). Dosya yoksa marka yazıyla gösterilir.
import { readdirSync } from 'node:fs';
import path from 'node:path';

let list = null;
/** Logosu olan marka anahtarları. */
export function brandLogos() {
  if (!list) {
    try {
      list = readdirSync(path.join(process.cwd(), 'public', 'ana', 'marka')).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5));
    } catch {
      list = [];
    }
  }
  return list;
}
