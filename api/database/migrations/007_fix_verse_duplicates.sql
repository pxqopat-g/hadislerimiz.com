-- Yinelenen (surah_id, number) ayet kayıtlarını temizler.
-- 007 migration #1062 hatası aldıysanız ÖNCE bunu çalıştırın.

-- Hangi sure/ayetler çift? (isteğe bağlı kontrol)
-- SELECT surah_id, number, COUNT(*) AS adet, GROUP_CONCAT(id ORDER BY id) AS id_listesi
-- FROM verses GROUP BY surah_id, number HAVING adet > 1;

-- Yinelenenleri sil: her (sure, ayet) için en küçük id kalır
DELETE v1 FROM verses v1
INNER JOIN verses v2
  ON v1.surah_id = v2.surah_id
 AND v1.number = v2.number
 AND v1.id > v2.id;

-- Sonra 007 migration'daki şu satırı tekrar çalıştırın:
-- ALTER TABLE verses ADD UNIQUE KEY uq_verses_surah_number (surah_id, number);
