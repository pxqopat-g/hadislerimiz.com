INSERT INTO site_settings (setting_key, setting_value)
VALUES (
  'social_links',
  '[{"platform":"x","url":"https://x.com/hadislerimizcom","enabled":true},{"platform":"instagram","url":"https://www.instagram.com/hadislerimizcom/","enabled":true}]'
)
ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);
