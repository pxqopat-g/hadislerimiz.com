-- Hadislerimiz.com MySQL Schema
-- PostgreSQL (Supabase) migration'larından dönüştürülmüştür

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------------
-- Users (hadith FK'ler sonra eklenir)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin', 'super_admin') NOT NULL DEFAULT 'user',
  display_name VARCHAR(255) NULL,
  first_name VARCHAR(100) NULL,
  last_name VARCHAR(100) NULL,
  phone VARCHAR(30) NULL,
  bio TEXT NULL,
  avatar_type ENUM('preset', 'upload') NOT NULL DEFAULT 'preset',
  avatar_value VARCHAR(500) NULL,
  pending_email VARCHAR(255) NULL,
  email_change_token VARCHAR(64) NULL,
  email_change_expires_at DATETIME NULL,
  email_verified_at DATETIME NULL,
  verification_token VARCHAR(64) NULL,
  reset_token VARCHAR(64) NULL,
  reset_expires_at DATETIME NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  email_notify_reengagement TINYINT(1) NOT NULL DEFAULT 1,
  email_notify_weekly_stats TINYINT(1) NOT NULL DEFAULT 0,
  last_active_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email),
  KEY idx_users_verification_token (verification_token),
  KEY idx_users_reset_token (reset_token),
  KEY idx_users_email_change_token (email_change_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Hadith content
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hadith_narrators (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(500) NOT NULL,
  slug VARCHAR(500) NOT NULL,
  honorific VARCHAR(50) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_narrators_slug (slug),
  KEY idx_narrators_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hadith_categories (
  id BIGINT NOT NULL,
  name VARCHAR(500) NOT NULL,
  slug VARCHAR(500) NOT NULL,
  description TEXT NULL,
  parent_id BIGINT NULL,
  hadith_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_slug (slug),
  KEY idx_categories_parent (parent_id),
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES hadith_categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hadiths (
  id INT NOT NULL AUTO_INCREMENT,
  content TEXT NOT NULL,
  content_char_length INT GENERATED ALWAYS AS (CHAR_LENGTH(content)) STORED,
  narrator VARCHAR(500) NOT NULL,
  source TEXT NULL,
  source_raw TEXT NOT NULL,
  explanation TEXT NULL,
  category_id BIGINT NULL,
  narrator_id BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_hadiths_category (category_id),
  KEY idx_hadiths_narrator (narrator_id),
  KEY idx_hadiths_char_length (content_char_length),
  FULLTEXT KEY ft_hadiths_search (content, narrator, source, source_raw),
  CONSTRAINT fk_hadiths_category FOREIGN KEY (category_id) REFERENCES hadith_categories(id) ON DELETE SET NULL,
  CONSTRAINT fk_hadiths_narrator FOREIGN KEY (narrator_id) REFERENCES hadith_narrators(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS hadiths_categories (
  hadith_id INT NOT NULL,
  category_id BIGINT NOT NULL,
  PRIMARY KEY (hadith_id, category_id),
  KEY idx_hc_category (category_id),
  CONSTRAINT fk_hc_hadith FOREIGN KEY (hadith_id) REFERENCES hadiths(id) ON DELETE CASCADE,
  CONSTRAINT fk_hc_category FOREIGN KEY (category_id) REFERENCES hadith_categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hadith_tags (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(500) NOT NULL,
  slug VARCHAR(500) NOT NULL,
  type ENUM('collection', 'book', 'narrator') NOT NULL,
  parent_id BIGINT NULL,
  hadith_count INT NOT NULL DEFAULT 0,
  description TEXT NULL,
  era VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_tags_slug (slug),
  KEY idx_tags_type_slug (type, slug),
  KEY idx_tags_type_count (type, hadith_count),
  KEY idx_tags_parent (parent_id),
  KEY idx_tags_type_name (type, name),
  CONSTRAINT fk_tags_parent FOREIGN KEY (parent_id) REFERENCES hadith_tags(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hadith_tag_links (
  hadith_id INT NOT NULL,
  tag_id BIGINT NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (hadith_id, tag_id),
  KEY idx_tag_links_tag (tag_id),
  KEY idx_tag_links_hadith (hadith_id),
  CONSTRAINT fk_tag_links_hadith FOREIGN KEY (hadith_id) REFERENCES hadiths(id) ON DELETE CASCADE,
  CONSTRAINT fk_tag_links_tag FOREIGN KEY (tag_id) REFERENCES hadith_tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- User membership (references hadiths)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS user_favorites (
  user_id INT UNSIGNED NOT NULL,
  hadith_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, hadith_id),
  KEY idx_user_favorites_hadith (hadith_id),
  CONSTRAINT fk_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_favorites_hadith FOREIGN KEY (hadith_id) REFERENCES hadiths(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_reading_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  hadith_id INT NOT NULL,
  viewed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_history_user_viewed (user_id, viewed_at DESC),
  KEY idx_history_hadith (hadith_id),
  CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_hadith FOREIGN KEY (hadith_id) REFERENCES hadiths(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Quran
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS surahs (
  id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  arabic_name VARCHAR(255) NOT NULL,
  verse_count INT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_surahs_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS verses (
  id BIGINT NOT NULL AUTO_INCREMENT,
  surah_id INT NOT NULL,
  number INT NOT NULL,
  arabic TEXT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_verses_surah_number (surah_id, number),
  KEY idx_verses_surah (surah_id),
  CONSTRAINT fk_verses_surah FOREIGN KEY (surah_id) REFERENCES surahs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS verse_translations (
  translation_id INT UNSIGNED NOT NULL,
  verse_id BIGINT NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (translation_id, verse_id),
  KEY idx_verse_translations_verse (verse_id),
  CONSTRAINT fk_vt_translation FOREIGN KEY (translation_id) REFERENCES quran_translations(id) ON DELETE CASCADE,
  CONSTRAINT fk_vt_verse FOREIGN KEY (verse_id) REFERENCES verses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_quran_preferences (
  user_id INT UNSIGNED NOT NULL,
  translation_id INT UNSIGNED NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_uqp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_uqp_translation FOREIGN KEY (translation_id) REFERENCES quran_translations(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  CONSTRAINT fk_uvs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_uvs_verse FOREIGN KEY (verse_id) REFERENCES verses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_khatm_cycles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  cancelled_at DATETIME NULL,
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
  CONSTRAINT fk_khatm_reads_cycle FOREIGN KEY (khatm_id) REFERENCES user_khatm_cycles(id) ON DELETE CASCADE,
  CONSTRAINT fk_khatm_reads_verse FOREIGN KEY (verse_id) REFERENCES verses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Religious calendar
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS religious_dates (
  id BIGINT NOT NULL AUTO_INCREMENT,
  hijri_date VARCHAR(100) NOT NULL,
  hijri_start VARCHAR(100) NOT NULL,
  hijri_end VARCHAR(100) NOT NULL,
  gregorian_date DATE NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  name VARCHAR(255) NOT NULL,
  year INT NOT NULL,
  type VARCHAR(50) NOT NULL,
  celebration_message TEXT NULL,
  PRIMARY KEY (id),
  KEY idx_religious_year (year),
  KEY idx_religious_gregorian (gregorian_date),
  KEY idx_religious_start (start_date),
  KEY idx_religious_end (end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Blog
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS blog_posts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(200) NOT NULL UNIQUE,
  title VARCHAR(300) NOT NULL,
  excerpt TEXT NULL,
  content MEDIUMTEXT NOT NULL,
  cover_image VARCHAR(500) NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  published_at DATETIME NULL,
  author_id INT UNSIGNED NULL,
  category_id INT UNSIGNED NULL,
  view_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_status_published (status, published_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Contact & logs
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS feedback_messages (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  subject VARCHAR(500) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status ENUM('pending', 'responded', 'archived') NOT NULL DEFAULT 'pending',
  responded_at DATETIME NULL,
  response TEXT NULL,
  PRIMARY KEY (id),
  KEY idx_feedback_status (status),
  KEY idx_feedback_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS system_logs (
  id BIGINT NOT NULL AUTO_INCREMENT,
  error_message TEXT NOT NULL,
  error_stack TEXT NULL,
  url VARCHAR(2048) NULL,
  user_agent VARCHAR(1024) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  metadata JSON NULL,
  status ENUM('unresolved', 'resolved') NOT NULL DEFAULT 'unresolved',
  resolved_at DATETIME NULL,
  resolution_notes TEXT NULL,
  PRIMARY KEY (id),
  KEY idx_logs_status (status),
  KEY idx_logs_created (created_at),
  KEY idx_logs_url (url(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hadith_comments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  hadith_id INT NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  content TEXT NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  reviewed_by INT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY idx_comments_hadith_status (hadith_id, status),
  KEY idx_comments_user (user_id),
  KEY idx_comments_status (status),
  CONSTRAINT fk_comments_hadith FOREIGN KEY (hadith_id) REFERENCES hadiths(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS api_cache (
  cache_key VARCHAR(255) NOT NULL,
  cache_data LONGTEXT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (cache_key),
  KEY idx_api_cache_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS diyanet_tokens (
  id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  access_token TEXT NOT NULL,
  refresh_token TEXT NULL,
  expires_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_rate_limits (
  ip_address VARCHAR(45) NOT NULL,
  attempt_count INT UNSIGNED NOT NULL DEFAULT 1,
  window_start DATETIME NOT NULL,
  PRIMARY KEY (ip_address)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
