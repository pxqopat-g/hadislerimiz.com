-- Okuma devam tercihleri (hadis uyarısı, kuran otomatik devam)
ALTER TABLE users
  ADD COLUMN hadith_resume_prompt_enabled TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN quran_auto_resume_enabled TINYINT(1) NOT NULL DEFAULT 1;
