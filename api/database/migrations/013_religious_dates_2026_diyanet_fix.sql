-- 2026 dini gün tarihlerini Diyanet Vakit Hesaplama takvimine göre düzelt
-- Kaynak: https://vakithesaplama.diyanet.gov.tr/dinigunler.php?yil=2026

UPDATE religious_dates SET
  hijri_date = '26 Receb 1447', hijri_start = '26 Receb 1447', hijri_end = '26 Receb 1447'
WHERE id = 21;

UPDATE religious_dates SET
  hijri_date = '14 Şaban 1447', hijri_start = '14 Şaban 1447', hijri_end = '14 Şaban 1447'
WHERE id = 22;

UPDATE religious_dates SET
  hijri_date = '26 Ramazan 1447', hijri_start = '26 Ramazan 1447', hijri_end = '26 Ramazan 1447'
WHERE id = 23;

UPDATE religious_dates SET
  hijri_date = '1 Ramazan 1447', hijri_start = '1 Ramazan 1447', hijri_end = '1 Ramazan 1447',
  gregorian_date = '2026-02-19', start_date = '2026-02-19', end_date = '2026-02-19'
WHERE id = 48;

UPDATE religious_dates SET
  gregorian_date = '2026-05-26', start_date = '2026-05-26', end_date = '2026-05-26'
WHERE id = 53;

UPDATE religious_dates SET
  gregorian_date = '2026-05-27', start_date = '2026-05-27', end_date = '2026-05-27'
WHERE id = 54;

UPDATE religious_dates SET
  gregorian_date = '2026-05-28', start_date = '2026-05-28', end_date = '2026-05-28'
WHERE id = 55;

UPDATE religious_dates SET
  gregorian_date = '2026-05-29', start_date = '2026-05-29', end_date = '2026-05-29'
WHERE id = 56;

UPDATE religious_dates SET
  gregorian_date = '2026-05-30', start_date = '2026-05-30', end_date = '2026-05-30'
WHERE id = 57;
