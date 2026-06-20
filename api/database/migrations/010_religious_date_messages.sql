-- Religious dates: admin-editable celebration messages
ALTER TABLE religious_dates
  ADD COLUMN celebration_message TEXT NULL AFTER type;

UPDATE religious_dates SET celebration_message = 'Bayramınız mübarek olsun. Bu mübarek günlerde sevdiklerinizle bir arada, huzur ve bereket dolu anlar geçirmenizi dileriz.' WHERE type = 'bayram' AND celebration_message IS NULL;

UPDATE religious_dates SET celebration_message = 'Arefeniz hayırlı olsun. Yarınki bayrama hazırlık gününüz mübarek olsun.' WHERE type = 'arefe' AND celebration_message IS NULL;

UPDATE religious_dates SET celebration_message = 'Kandiliniz mübarek olsun. Bu mübarek gecede dualarınızın kabul olması dileğiyle.' WHERE type = 'kandil' AND celebration_message IS NULL;

UPDATE religious_dates SET celebration_message = 'Ramazan ayınız mübarek olsun. Bu mübarek ayda oruçlarınız ve ibadetleriniz kabul olsun.' WHERE type = 'ramazan' AND celebration_message IS NULL;

UPDATE religious_dates SET celebration_message = 'Üç aylarınız mübarek olsun. Bu mübarek günlerde ibadetleriniz kabul olsun.' WHERE type = 'three_months' AND celebration_message IS NULL;

UPDATE religious_dates SET celebration_message = 'Hicri yılınız mübarek olsun.' WHERE type = 'new_year' AND celebration_message IS NULL;

UPDATE religious_dates SET celebration_message = 'Aşure gününüz mübarek olsun.' WHERE type = 'ashura' AND celebration_message IS NULL;
