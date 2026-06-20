-- Hero content: custom display text, hadith or verse type
ALTER TABLE hero_hadiths
  ADD COLUMN content_type VARCHAR(10) NOT NULL DEFAULT 'hadith' AFTER id,
  ADD COLUMN display_text TEXT NULL AFTER content_type,
  ADD COLUMN verse_id BIGINT NULL AFTER hadith_id;

ALTER TABLE hero_hadiths
  MODIFY hadith_id INT NULL;

ALTER TABLE hero_hadiths
  ADD UNIQUE KEY uq_hero_verse (verse_id);

ALTER TABLE hero_hadiths
  ADD CONSTRAINT fk_hero_verse FOREIGN KEY (verse_id) REFERENCES verses(id) ON DELETE CASCADE;

UPDATE hero_hadiths SET display_text = 'Dünya ehlinin değer verdiği, peşinden koştuğu şey maldır.' WHERE hadith_id = 5649 AND (display_text IS NULL OR display_text = '');
UPDATE hero_hadiths SET display_text = 'İpeği dünyada giyen, ahirette giyemez.' WHERE hadith_id = 5275 AND (display_text IS NULL OR display_text = '');
UPDATE hero_hadiths SET display_text = 'Müslüman, diğer Müslümanların elinden ve dilinden zarar görmedikleri kimsedir.' WHERE hadith_id = 32 AND (display_text IS NULL OR display_text = '');
UPDATE hero_hadiths SET display_text = 'Kim bir ayıp görür ve onu örterse, diri diri gömülmüş bir kızı ihya etmiş gibi olur.' WHERE hadith_id = 3418 AND (display_text IS NULL OR display_text = '');
UPDATE hero_hadiths SET display_text = 'Kardeşine karşı şamata yapma. Allah ona afiyet sana da belayı verir.' WHERE hadith_id = 5887 AND (display_text IS NULL OR display_text = '');
UPDATE hero_hadiths SET display_text = 'Ey Ali, Bakışına bakış ekleme. Zira ilk bakış sanadır, ama ikinci bakış aleyhinedir.' WHERE hadith_id = 3424 AND (display_text IS NULL OR display_text = '');
