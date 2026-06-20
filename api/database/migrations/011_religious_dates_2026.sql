-- 2026 Ramazan ve bayram kayıtları (eksik veri düzeltmesi)

INSERT INTO religious_dates
  (id, hijri_date, hijri_start, hijri_end, gregorian_date, start_date, end_date, name, year, type)
VALUES
  (48, '1 Ramazan 1447', '1 Ramazan 1447', '1 Ramazan 1447', '2026-02-18', '2026-02-18', '2026-02-18', 'Ramazan Başlangıcı', 2026, 'ramazan'),
  (49, '29 Ramazan 1447', '29 Ramazan 1447', '29 Ramazan 1447', '2026-03-19', '2026-03-19', '2026-03-19', 'Ramazan Bayramı Arefesi', 2026, 'arefe'),
  (50, '1 Şevval 1447', '1 Şevval 1447', '1 Şevval 1447', '2026-03-20', '2026-03-20', '2026-03-20', 'Ramazan Bayramı 1. Gün', 2026, 'bayram'),
  (51, '2 Şevval 1447', '2 Şevval 1447', '2 Şevval 1447', '2026-03-21', '2026-03-21', '2026-03-21', 'Ramazan Bayramı 2. Gün', 2026, 'bayram'),
  (52, '3 Şevval 1447', '3 Şevval 1447', '3 Şevval 1447', '2026-03-22', '2026-03-22', '2026-03-22', 'Ramazan Bayramı 3. Gün', 2026, 'bayram'),
  (53, '9 Zilhicce 1447', '9 Zilhicce 1447', '9 Zilhicce 1447', '2026-05-25', '2026-05-25', '2026-05-25', 'Kurban Bayramı Arefesi', 2026, 'arefe'),
  (54, '10 Zilhicce 1447', '10 Zilhicce 1447', '10 Zilhicce 1447', '2026-05-26', '2026-05-26', '2026-05-26', 'Kurban Bayramı 1. Gün', 2026, 'bayram'),
  (55, '11 Zilhicce 1447', '11 Zilhicce 1447', '11 Zilhicce 1447', '2026-05-27', '2026-05-27', '2026-05-27', 'Kurban Bayramı 2. Gün', 2026, 'bayram'),
  (56, '12 Zilhicce 1447', '12 Zilhicce 1447', '12 Zilhicce 1447', '2026-05-28', '2026-05-28', '2026-05-28', 'Kurban Bayramı 3. Gün', 2026, 'bayram'),
  (57, '13 Zilhicce 1447', '13 Zilhicce 1447', '13 Zilhicce 1447', '2026-05-29', '2026-05-29', '2026-05-29', 'Kurban Bayramı 4. Gün', 2026, 'bayram')
AS new_row
ON DUPLICATE KEY UPDATE
  hijri_date = new_row.hijri_date,
  hijri_start = new_row.hijri_start,
  hijri_end = new_row.hijri_end,
  gregorian_date = new_row.gregorian_date,
  start_date = new_row.start_date,
  end_date = new_row.end_date,
  name = new_row.name,
  year = new_row.year,
  type = new_row.type;
