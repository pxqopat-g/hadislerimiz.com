-- Religious dates: support date ranges (Ramazan, bayram, etc.)

ALTER TABLE religious_dates
  ADD COLUMN start_date DATE NULL AFTER gregorian_date,
  ADD COLUMN end_date DATE NULL AFTER start_date,
  ADD COLUMN hijri_start VARCHAR(100) NULL AFTER hijri_date,
  ADD COLUMN hijri_end VARCHAR(100) NULL AFTER hijri_start;

UPDATE religious_dates
SET
  start_date = gregorian_date,
  end_date = gregorian_date,
  hijri_start = hijri_date,
  hijri_end = hijri_date
WHERE start_date IS NULL;

ALTER TABLE religious_dates
  MODIFY start_date DATE NOT NULL,
  MODIFY end_date DATE NOT NULL,
  MODIFY hijri_start VARCHAR(100) NOT NULL,
  MODIFY hijri_end VARCHAR(100) NOT NULL;

ALTER TABLE religious_dates
  ADD KEY idx_religious_start (start_date),
  ADD KEY idx_religious_end (end_date);
