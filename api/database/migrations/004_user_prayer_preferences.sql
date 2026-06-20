-- User prayer location preferences

ALTER TABLE users
  ADD COLUMN prayer_country_id INT NULL,
  ADD COLUMN prayer_state_id INT NULL,
  ADD COLUMN prayer_city_id INT NULL,
  ADD COLUMN prayer_country_name VARCHAR(255) NULL,
  ADD COLUMN prayer_state_name VARCHAR(255) NULL,
  ADD COLUMN prayer_city_name VARCHAR(255) NULL;
