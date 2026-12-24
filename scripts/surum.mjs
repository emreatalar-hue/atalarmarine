// Yayındaki sürümün parmak izi: kaynak dosyaların özeti public/surum.txt'ye yazılır.
// GitHub akışı aynı özeti hesaplar; canlıdaki https://atalarmarine.com/surum.txt ile aynıysa yeni sürüm gerçekten yayındadır.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const KOK = join(import.meta.dirname, '..');
const YOLLAR = ['app', 'components', 'data', 'lib', 'public', 'scripts', 'middleware.js', 'next.config.mjs', 'package-lock.json', 'package.json'];

function dosyalar(yol) {
  let s;
  try { s = statSync(join(KOK, yol)); } catch { return []; }
  if (s.isFile()) return yol === 'public/surum.txt' ? [] : [yol];
  return readdirSync(join(KOK, yol)).flatMap((ad) => dosyalar(`${yol}/${ad}`));
}

const ozet = createHash('sha256');
for (const yol of YOLLAR.flatMap(dosyalar).sort()) ozet.update(yol).update('\0').update(readFileSync(join(KOK, yol))).update('\0');
const surum = ozet.digest('hex').slice(0, 16);
if (process.argv.includes('--yaz')) writeFileSync(join(KOK, 'public/surum.txt'), `${surum}\n`);
console.log(surum);
