// Kaynak açıklaması birebir gösterilen ürünler (data/birebir.json; Emre'nin kararı, 2026-12-26).
import DATA from '../../data/birebir.json' with { type: 'json' };

export const BIREBIR = new Set(DATA.birebir);
export const ACIKLAMA_ESAS = new Set(DATA.aciklamaEsas);
