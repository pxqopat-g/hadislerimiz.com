-- Hadis aciklamasi (serh), hadis guncelleme tarihi ve kategori derleme metni

-- hadiths.explanation
SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'hadiths'
    AND COLUMN_NAME = 'explanation'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE hadiths ADD COLUMN explanation TEXT NULL AFTER source_raw',
  'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- hadiths.updated_at (degisiklikte otomatik guncellenir)
SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'hadiths'
    AND COLUMN_NAME = 'updated_at'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE hadiths ADD COLUMN updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP AFTER created_at',
  'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- hadith_categories.description (konu bazli derleme/giris metni)
SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'hadith_categories'
    AND COLUMN_NAME = 'description'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE hadith_categories ADD COLUMN description TEXT NULL AFTER slug',
  'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
