-- Multi-translation Quran schema
-- Not: Yinelenen ayet varsa önce 007_fix_verse_duplicates.sql çalıştırın.

CREATE TABLE IF NOT EXISTS quran_translations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(50) NOT NULL,
  name VARCHAR(255) NOT NULL,
  translator VARCHAR(255) NOT NULL DEFAULT '',
  language VARCHAR(10) NOT NULL DEFAULT 'tr',
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_quran_translations_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO quran_translations (slug, name, translator, language, is_default, sort_order) VALUES
('tr.diyanet', 'Türkiye Diyanet İşleri Başkanlığı', 'Diyanet İşleri', 'tr', 1, 1),
('tr.yazir', 'Elmalılı Hamdi Yazır', 'Elmalılı Hamdi Yazır', 'tr', 0, 2)
ON DUPLICATE KEY UPDATE name = VALUES(name), translator = VALUES(translator);

-- Yinelenen (surah_id, number) kayıtlarını temizle — en düşük id kalır
DELETE v1 FROM verses v1
INNER JOIN verses v2
  ON v1.surah_id = v2.surah_id
 AND v1.number = v2.number
 AND v1.id > v2.id;

-- Benzersiz indeks (yoksa ekle; #1061 alıyorsanız zaten var demektir — atlayın)
SET @idx_exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'verses'
    AND index_name = 'uq_verses_surah_number'
);
SET @add_idx_sql := IF(
  @idx_exists > 0,
  'SELECT ''uq_verses_surah_number zaten mevcut'' AS info',
  'ALTER TABLE verses ADD UNIQUE KEY uq_verses_surah_number (surah_id, number)'
);
PREPARE add_idx_stmt FROM @add_idx_sql;
EXECUTE add_idx_stmt;
DEALLOCATE PREPARE add_idx_stmt;

CREATE TABLE IF NOT EXISTS verse_translations (
  translation_id INT UNSIGNED NOT NULL,
  verse_id BIGINT NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (translation_id, verse_id),
  KEY idx_verse_translations_verse (verse_id),
  CONSTRAINT fk_vt_translation FOREIGN KEY (translation_id) REFERENCES quran_translations(id) ON DELETE CASCADE,
  CONSTRAINT fk_vt_verse FOREIGN KEY (verse_id) REFERENCES verses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migrate existing turkish column into verse_translations (Diyanet)
-- turkish sütunu yoksa bu blok hata verir; o durumda atlayın.
INSERT IGNORE INTO verse_translations (translation_id, verse_id, text)
SELECT
  (SELECT id FROM quran_translations WHERE slug = 'tr.diyanet' LIMIT 1),
  v.id,
  v.turkish
FROM verses v
WHERE v.turkish IS NOT NULL AND TRIM(v.turkish) != '';

CREATE TABLE IF NOT EXISTS user_quran_preferences (
  user_id INT UNSIGNED NOT NULL,
  translation_id INT UNSIGNED NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_uqp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_uqp_translation FOREIGN KEY (translation_id) REFERENCES quran_translations(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Drop legacy column after migration (sütun yoksa atlayın)
ALTER TABLE verses DROP COLUMN turkish;
