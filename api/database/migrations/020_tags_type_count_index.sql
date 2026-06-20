-- Etiket listelerinde hadith_count sıralaması için indeks

SET @idx_exists = (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'hadith_tags'
    AND INDEX_NAME = 'idx_tags_type_count'
);

SET @sql = IF(
  @idx_exists = 0,
  'ALTER TABLE hadith_tags ADD KEY idx_tags_type_count (type, hadith_count)',
  'SELECT 1'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
