-- İptal edilen hatimleri tamamlanmış sayımdan ayır
ALTER TABLE user_khatm_cycles
  ADD COLUMN cancelled_at DATETIME NULL AFTER completed_at,
  ADD KEY idx_khatm_cancelled (user_id, cancelled_at);
