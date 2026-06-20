-- Hadis kaynak onarımı: ham metin + yapılandırılmış atıflar

ALTER TABLE hadiths
  MODIFY COLUMN source TEXT NULL;

ALTER TABLE hadiths
  ADD COLUMN source_raw TEXT NULL AFTER source;

UPDATE hadiths SET source_raw = source WHERE source_raw IS NULL OR source_raw = '';

ALTER TABLE hadiths
  MODIFY COLUMN source_raw TEXT NOT NULL;

CREATE TABLE IF NOT EXISTS hadith_citations (
  id BIGINT NOT NULL AUTO_INCREMENT,
  hadith_id INT NOT NULL,
  sort_order SMALLINT NOT NULL,
  collection_tag_id BIGINT NOT NULL,
  book_tag_id BIGINT NULL,
  bab_numbers VARCHAR(100) NULL,
  hadith_number VARCHAR(50) NULL,
  volume SMALLINT NULL,
  page_start SMALLINT NULL,
  page_end SMALLINT NULL,
  raw_segment TEXT NOT NULL,
  editorial_note TEXT NULL,
  parse_status ENUM('ok', 'partial', 'manual') NOT NULL DEFAULT 'ok',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_citations_hadith (hadith_id),
  KEY idx_citations_collection (collection_tag_id),
  KEY idx_citations_book (book_tag_id),
  KEY idx_citations_status (parse_status),
  CONSTRAINT fk_citations_hadith FOREIGN KEY (hadith_id) REFERENCES hadiths(id) ON DELETE CASCADE,
  CONSTRAINT fk_citations_collection FOREIGN KEY (collection_tag_id) REFERENCES hadith_tags(id) ON DELETE CASCADE,
  CONSTRAINT fk_citations_book FOREIGN KEY (book_tag_id) REFERENCES hadith_tags(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
