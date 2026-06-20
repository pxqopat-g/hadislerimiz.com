-- E-posta bildirim tercihleri ve son aktivite
ALTER TABLE users
  ADD COLUMN email_notify_reengagement TINYINT(1) NOT NULL DEFAULT 1 AFTER prayer_city_name,
  ADD COLUMN email_notify_weekly_stats TINYINT(1) NOT NULL DEFAULT 0 AFTER email_notify_reengagement,
  ADD COLUMN last_active_at DATETIME NULL AFTER email_notify_weekly_stats;
