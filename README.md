# Günlük fiyat kaydı

Batı Teknoloji ürünlerinin (Soleron, Lexron, Pantec, EVE, Chisage, Deye) günlük fiyat ve stok kaydı. Emre'nin kararı, 2026-12-31.

- Bu dal siteyle birleştirilmez, `main` ya da `magaza` dalına gönderilmez; gönderimi yayın başlatmaz.
- `bati/YYYY-AA-GG.json`: o gün okunan liste, `{ "KOD": [yuvarlanmış TL fiyat, stokta mı] }`. "bekle" yazılı ürünler kayıtta yoktur.
- `node kaydet.mjs /tmp/bati.json`: listeyi bir önceki kayıtla karşılaştırır, sonra bugünün kaydını yazar.
