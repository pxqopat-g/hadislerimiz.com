/**
 * Supabase içerik verilerini JSON dosyalarına export eder.
 * Kullanım: node scripts/export-supabase.mjs
 * Gerekli env: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (veya SUPABASE_SERVICE_ROLE_KEY)
 */

import { createClient } from '@supabase/supabase-js';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const outDir = join(root, 'api', 'database', 'exports');

const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('SUPABASE_URL ve SUPABASE key gerekli');
  process.exit(1);
}

const supabase = createClient(url, key);
mkdirSync(outDir, { recursive: true });

const TABLES = [
  'hadith_narrators',
  'hadith_categories',
  'hadiths',
    'hadith_tags',
    'hadith_citations',
    'hadith_tag_links',
  'surahs',
  'verses',
  'religious_dates',
];

async function exportTable(name) {
  const pageSize = 1000;
  let from = 0;
  const all = [];

  while (true) {
    const { data, error } = await supabase
      .from(name)
      .select('*')
      .range(from, from + pageSize - 1);

    if (error) {
      if (error.message.includes('does not exist')) {
        console.warn(`${name}: tablo yok, atlanıyor (${error.message})`);
        return;
      }
      throw new Error(`${name}: ${error.message}`);
    }

    if (!data?.length) break;
    all.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  const path = join(outDir, `${name}.json`);
  writeFileSync(path, JSON.stringify(all, null, 2), 'utf8');
  console.log(`${name}: ${all.length} kayıt -> ${path}`);
}

async function main() {
  for (const table of TABLES) {
    await exportTable(table);
  }
  console.log('Export tamamlandı.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
