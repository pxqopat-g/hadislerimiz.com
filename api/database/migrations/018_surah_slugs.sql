-- Sure SEO slug'ları (permalink: /kuran/bakara, /kuran/bakara/255)
ALTER TABLE surahs
  ADD COLUMN slug VARCHAR(100) NULL AFTER name;

UPDATE surahs SET slug = CASE id
  WHEN 1 THEN 'fatiha' WHEN 2 THEN 'bakara' WHEN 3 THEN 'ali-imran' WHEN 4 THEN 'nisa' WHEN 5 THEN 'maide'
  WHEN 6 THEN 'enam' WHEN 7 THEN 'araf' WHEN 8 THEN 'enfal' WHEN 9 THEN 'tevbe' WHEN 10 THEN 'yunus'
  WHEN 11 THEN 'hud' WHEN 12 THEN 'yusuf' WHEN 13 THEN 'rad' WHEN 14 THEN 'ibrahim' WHEN 15 THEN 'hicr'
  WHEN 16 THEN 'nahl' WHEN 17 THEN 'isra' WHEN 18 THEN 'kehf' WHEN 19 THEN 'meryem' WHEN 20 THEN 'ta-ha'
  WHEN 21 THEN 'enbiya' WHEN 22 THEN 'hac' WHEN 23 THEN 'muminun' WHEN 24 THEN 'nur' WHEN 25 THEN 'furkan'
  WHEN 26 THEN 'suara' WHEN 27 THEN 'neml' WHEN 28 THEN 'kasas' WHEN 29 THEN 'ankebut' WHEN 30 THEN 'rum'
  WHEN 31 THEN 'lokman' WHEN 32 THEN 'secde' WHEN 33 THEN 'ahzab' WHEN 34 THEN 'sebe' WHEN 35 THEN 'fatir'
  WHEN 36 THEN 'yasin' WHEN 37 THEN 'saffat' WHEN 38 THEN 'sad' WHEN 39 THEN 'zumer' WHEN 40 THEN 'mumin'
  WHEN 41 THEN 'fussilet' WHEN 42 THEN 'sura' WHEN 43 THEN 'zuhruf' WHEN 44 THEN 'duhan' WHEN 45 THEN 'casiye'
  WHEN 46 THEN 'ahkaf' WHEN 47 THEN 'muhammed' WHEN 48 THEN 'fetih' WHEN 49 THEN 'hucurat' WHEN 50 THEN 'kaf'
  WHEN 51 THEN 'zariyat' WHEN 52 THEN 'tur' WHEN 53 THEN 'necm' WHEN 54 THEN 'kamer' WHEN 55 THEN 'rahman'
  WHEN 56 THEN 'vakia' WHEN 57 THEN 'hadid' WHEN 58 THEN 'mucadele' WHEN 59 THEN 'hasr' WHEN 60 THEN 'mumtehine'
  WHEN 61 THEN 'saf' WHEN 62 THEN 'cuma' WHEN 63 THEN 'munafikun' WHEN 64 THEN 'tegabun' WHEN 65 THEN 'talak'
  WHEN 66 THEN 'tahrim' WHEN 67 THEN 'mulk' WHEN 68 THEN 'kalem' WHEN 69 THEN 'hakka' WHEN 70 THEN 'mearic'
  WHEN 71 THEN 'nuh' WHEN 72 THEN 'cin' WHEN 73 THEN 'muzzemmil' WHEN 74 THEN 'muddessir' WHEN 75 THEN 'kiyamet'
  WHEN 76 THEN 'insan' WHEN 77 THEN 'murselat' WHEN 78 THEN 'nebe' WHEN 79 THEN 'naziat' WHEN 80 THEN 'abese'
  WHEN 81 THEN 'tekvvir' WHEN 82 THEN 'infitar' WHEN 83 THEN 'mutaffifin' WHEN 84 THEN 'insikak' WHEN 85 THEN 'buruc'
  WHEN 86 THEN 'tarik' WHEN 87 THEN 'ala' WHEN 88 THEN 'gasiye' WHEN 89 THEN 'fecr' WHEN 90 THEN 'beled'
  WHEN 91 THEN 'sems' WHEN 92 THEN 'leyl' WHEN 93 THEN 'duha' WHEN 94 THEN 'insirah' WHEN 95 THEN 'tin'
  WHEN 96 THEN 'alak' WHEN 97 THEN 'kadr' WHEN 98 THEN 'beyyine' WHEN 99 THEN 'zilzal' WHEN 100 THEN 'adiyat'
  WHEN 101 THEN 'karia' WHEN 102 THEN 'tekasur' WHEN 103 THEN 'asr' WHEN 104 THEN 'humeze' WHEN 105 THEN 'fil'
  WHEN 106 THEN 'kureys' WHEN 107 THEN 'maun' WHEN 108 THEN 'kevser' WHEN 109 THEN 'kafirun' WHEN 110 THEN 'nasr'
  WHEN 111 THEN 'tebbet' WHEN 112 THEN 'ihlas' WHEN 113 THEN 'felak' WHEN 114 THEN 'nas'
  ELSE slug
END;

ALTER TABLE surahs
  MODIFY slug VARCHAR(100) NOT NULL,
  ADD UNIQUE KEY uk_surahs_slug (slug);
