-- Hadis araması için FULLTEXT indeks (production'da eksikse ekler)
ALTER TABLE hadiths
  ADD FULLTEXT KEY ft_hadiths_search (content, narrator, source, source_raw);
