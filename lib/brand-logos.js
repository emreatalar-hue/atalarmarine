// Logosu olan markalar: public/ana/marka/<marka anahtarı>.webp (220×100). Anahtar: lib/rows.js brandKey. Dosya yoksa marka yazıyla gösterilir.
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
