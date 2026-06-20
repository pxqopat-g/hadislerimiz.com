-- User profile extensions

ALTER TABLE users
  ADD COLUMN first_name VARCHAR(100) NULL AFTER display_name,
  ADD COLUMN last_name VARCHAR(100) NULL AFTER first_name,
  ADD COLUMN phone VARCHAR(30) NULL AFTER last_name,
  ADD COLUMN bio TEXT NULL AFTER phone,
  ADD COLUMN avatar_type ENUM('preset', 'upload') NOT NULL DEFAULT 'preset' AFTER bio,
  ADD COLUMN avatar_value VARCHAR(500) NULL AFTER avatar_type,
  ADD COLUMN pending_email VARCHAR(255) NULL AFTER avatar_value,
  ADD COLUMN email_change_token VARCHAR(64) NULL AFTER pending_email,
  ADD COLUMN email_change_expires_at DATETIME NULL AFTER email_change_token;

ALTER TABLE users
  ADD KEY idx_users_email_change_token (email_change_token);

-- Hadith comments (moderated)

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

-- Contact rate limiting

CREATE TABLE IF NOT EXISTS contact_rate_limits (
  ip_address VARCHAR(45) NOT NULL,
  attempt_count INT UNSIGNED NOT NULL DEFAULT 1,
  window_start DATETIME NOT NULL,
  PRIMARY KEY (ip_address)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
