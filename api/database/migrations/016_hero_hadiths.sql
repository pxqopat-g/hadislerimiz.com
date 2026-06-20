CREATE TABLE IF NOT EXISTS hero_hadiths (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hadith_id INT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_hero_hadith (hadith_id),
  FOREIGN KEY (hadith_id) REFERENCES hadiths(id) ON DELETE CASCADE
);

INSERT INTO hero_hadiths (hadith_id, sort_order, is_active) VALUES
  (5649, 1, 1),
  (5275, 2, 1),
  (32, 3, 1),
  (3418, 4, 1),
  (5887, 5, 1),
  (3424, 6, 1)
ON DUPLICATE KEY UPDATE sort_order = VALUES(sort_order);
