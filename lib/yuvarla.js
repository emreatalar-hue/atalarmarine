// Saf modül (tarayıcıda da kullanılır).
/**
 * Satış fiyatı yuvarlama (Emre'nin kararı; 2026-12-25'ten beri bütün ürünlerde): 10.000 TL ve üzeri …995'e, altı …95'e, her zaman yukarı.
 * 500 TL ve altı yalnız yukarı tam liraya çıkar: …95 kuralı 5 TL'lik vidayı 95 TL yapardı.
 * 83.421 → 83.995; 83.996 → 84.995; 1.240 → 1.295; 5,29 → 6. Geçersiz fiyat → 0.
 */
export function roundRetail(v) {
  const n = Number(v);
  if (!(n > 0) || !Number.isFinite(n)) return 0;
  if (n <= 500) return Math.ceil(n - 1e-9);
  const up = (step) => Math.ceil((n + 5) / step - 1e-9) * step - 5;
  return n >= 10000 ? up(1000) : up(100);
}
