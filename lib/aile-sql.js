// Aile kartının ortak adı için SQL parçası: aksesuar ve parça çeşitleri (lib/sync/cesit-duzelt.js YAN) ortak adı bozmasın diye sayılmaz;
// ailede (süzgece uyan) yalnız onlar varsa hepsinin adına bakılır.
import { YAN } from './sync/cesit-duzelt.js';

const KOD = [...YAN].filter((k) => /^[0-9A-Z]+$/.test(k)).map((k) => `'${k}'`).join(',');

/** col: "name" ya da "q.name"; fn: 'min' | 'max'. */
export const ANA_AD = (col, fn) => {
  const all = `${fn}(${col} COLLATE "C")`;
  return KOD ? `coalesce(${all} FILTER (WHERE NOT (${col.replace(/name$/, 'sku')} = ANY(ARRAY[${KOD}]))), ${all})` : all;
};
