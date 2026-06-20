-- Hadis metin uzunluğu: indeksli filtreleme (kısa hadis sorguları)

SET @col_exists = (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'hadiths'
    AND COLUMN_NAME = 'content_char_length'
);

SET @sql = IF(
  @col_exists = 0,
  'ALTER TABLE hadiths
     ADD COLUMN content_char_length INT GENERATED ALWAYS AS (CHAR_LENGTH(content)) STORED,
     ADD INDEX idx_hadiths_char_length (content_char_length)',
  'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
