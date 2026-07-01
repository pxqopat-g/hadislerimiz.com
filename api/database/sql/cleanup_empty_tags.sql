-- Boş nakleden / kaynak etiketlerini temizleme (önizleme + silme)
-- Güvenli kriter: hadith_tag_links kaydı yok + ek koşullar (aşağıda)
-- Panelden çalıştırmak için: Bakım İşlemleri → "Boş Nakleden ve Kaynakları Temizle"

-- ---------------------------------------------------------------------------
-- 1) ÖNİZLEME — silmeden önce mutlaka çalıştırın
-- ---------------------------------------------------------------------------

-- Boş nakledenler
SELECT t.id, t.name, t.slug, t.hadith_count
FROM hadith_tags t
WHERE t.type = 'narrator'
  AND NOT EXISTS (SELECT 1 FROM hadith_tag_links l WHERE l.tag_id = t.id)
ORDER BY t.name;

-- Boş kitap/bölümler (atıf kaydı da olmamalı)
SELECT t.id, t.name, t.slug, t.hadith_count, t.parent_id
FROM hadith_tags t
WHERE t.type = 'book'
  AND NOT EXISTS (SELECT 1 FROM hadith_tag_links l WHERE l.tag_id = t.id)
  AND NOT EXISTS (SELECT 1 FROM hadith_citations c WHERE c.book_tag_id = t.id)
ORDER BY t.name;

-- Boş koleksiyonlar (alt kitap, atıf ve gizli slug olmamalı)
SELECT t.id, t.name, t.slug, t.hadith_count
FROM hadith_tags t
WHERE t.type = 'collection'
  AND NOT EXISTS (SELECT 1 FROM hadith_tag_links l WHERE l.tag_id = t.id)
  AND NOT EXISTS (SELECT 1 FROM hadith_tags b WHERE b.parent_id = t.id)
  AND NOT EXISTS (SELECT 1 FROM hadith_citations c WHERE c.collection_tag_id = t.id)
  AND t.slug NOT IN ('rezin')
ORDER BY t.name;

-- ---------------------------------------------------------------------------
-- 2) SİLME — önizlemeyi kontrol ettikten sonra
-- ---------------------------------------------------------------------------

-- Boş nakledenler
DELETE t
FROM hadith_tags t
WHERE t.type = 'narrator'
  AND NOT EXISTS (SELECT 1 FROM hadith_tag_links l WHERE l.tag_id = t.id);

-- Boş kitap/bölümler
DELETE t
FROM hadith_tags t
WHERE t.type = 'book'
  AND NOT EXISTS (SELECT 1 FROM hadith_tag_links l WHERE l.tag_id = t.id)
  AND NOT EXISTS (SELECT 1 FROM hadith_citations c WHERE c.book_tag_id = t.id);

-- Boş koleksiyonlar
DELETE t
FROM hadith_tags t
WHERE t.type = 'collection'
  AND NOT EXISTS (SELECT 1 FROM hadith_tag_links l WHERE l.tag_id = t.id)
  AND NOT EXISTS (SELECT 1 FROM hadith_tags b WHERE b.parent_id = t.id)
  AND NOT EXISTS (SELECT 1 FROM hadith_citations c WHERE c.collection_tag_id = t.id)
  AND t.slug NOT IN ('rezin');
