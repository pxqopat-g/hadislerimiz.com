-- User Quran progress: favorites, read, memorized, khatm

CREATE TABLE IF NOT EXISTS user_verse_states (
  user_id INT UNSIGNED NOT NULL,
  verse_id BIGINT NOT NULL,
  is_favorite TINYINT(1) NOT NULL DEFAULT 0,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  is_memorized TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  memorized_at DATETIME NULL,
  favorited_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, verse_id),
  KEY idx_uvs_verse (verse_id),
  KEY idx_uvs_user_read (user_id, is_read),
  KEY idx_uvs_user_mem (user_id, is_memorized),
  CONSTRAINT fk_uvs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_uvs_verse FOREIGN KEY (verse_id) REFERENCES verses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_khatm_cycles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  verses_read_count INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_khatm_user_active (user_id, completed_at),
  CONSTRAINT fk_khatm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_khatm_verse_reads (
  khatm_id BIGINT UNSIGNED NOT NULL,
  verse_id BIGINT NOT NULL,
  read_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (khatm_id, verse_id),
  KEY idx_khatm_reads_verse (verse_id),
  CONSTRAINT fk_khatm_reads_cycle FOREIGN KEY (khatm_id) REFERENCES user_khatm_cycles(id) ON DELETE CASCADE,
  CONSTRAINT fk_khatm_reads_verse FOREIGN KEY (verse_id) REFERENCES verses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
