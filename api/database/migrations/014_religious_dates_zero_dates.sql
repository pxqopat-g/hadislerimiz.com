-- Eski kayıtlarda start_date/end_date = '0000-00-00' olduğu için takvim 1899 gösteriyordu.
-- gregorian_date ve hijri_date ile doldur.
-- NOT: WHERE içinde '0000-00-00' literal kullanmayın (NO_ZERO_DATE modunda hata verir).

UPDATE religious_dates
SET
  start_date = gregorian_date,
  end_date = gregorian_date
WHERE start_date IS NULL
   OR end_date IS NULL
   OR DATE_FORMAT(start_date, '%Y-%m-%d') = '0000-00-00'
   OR DATE_FORMAT(end_date, '%Y-%m-%d') = '0000-00-00';

UPDATE religious_dates
SET
  hijri_start = hijri_date,
  hijri_end = hijri_date
WHERE hijri_start = ''
   OR hijri_end = ''
   OR hijri_start IS NULL
   OR hijri_end IS NULL;
