import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

type GuideRow = {
  syntax: string;
  result: string;
};

type GuideSection = {
  title: string;
  rows: GuideRow[];
  example?: string;
  note?: string;
};

const SECTIONS: GuideSection[] = [
  {
    title: 'Başlıklar',
    rows: [
      { syntax: '# Başlık 1', result: 'En büyük başlık (sayfada nadiren)' },
      { syntax: '## Başlık 2', result: 'Ana bölüm başlığı' },
      { syntax: '### Başlık 3', result: 'Alt bölüm başlığı' },
    ],
  },
  {
    title: 'Metin biçimlendirme',
    rows: [
      { syntax: '**kalın metin**', result: 'Kalın (strong)' },
      { syntax: '*italik metin*', result: 'İtalik (em)' },
      { syntax: '***kalın ve italik***', result: 'Kalın + italik' },
      { syntax: '~~üstü çizili~~', result: 'Üstü çizili' },
    ],
  },
  {
    title: 'Paragraf ve satır',
    rows: [
      { syntax: 'Boş satır', result: 'Yeni paragraf' },
      { syntax: 'Satır sonu  \\n  (iki boşluk + Enter)', result: 'Satır kırılması (aynı paragraf)' },
      { syntax: '---', result: 'Yatay çizgi (ayırıcı)' },
    ],
  },
  {
    title: 'Linkler',
    rows: [
      { syntax: '[görünen metin](https://ornek.com)', result: 'Dış link (yeni sekmede açılır)' },
      { syntax: '[hadise git](/hadisler/123/slug)', result: 'Site içi link (aynı sekme)' },
      { syntax: '<https://ornek.com>', result: 'Otomatik tıklanabilir URL' },
    ],
  },
  {
    title: 'Listeler',
    rows: [
      { syntax: '- madde', result: 'Noktalı liste' },
      { syntax: '* madde', result: 'Noktalı liste (alternatif)' },
      { syntax: '1. birinci', result: 'Numaralı liste' },
      { syntax: '2. ikinci', result: 'Numaralı listenin devamı' },
    ],
    note: 'Liste maddeleri arasında boş satır bırakmayın; aksi halde paragraf olarak ayrılır.',
  },
  {
    title: 'Alıntı (blockquote)',
    rows: [
      { syntax: '> alıntı metni', result: 'Sol çizgili alıntı bloğu' },
      { syntax: '> *italik hadis metni*', result: 'Alıntı içinde italik' },
    ],
  },
  {
    title: 'Kaynak / dipnot',
    rows: [
      { syntax: 'Metin içinde [^1]', result: 'Üst simgeli kaynak numarası (tıklanınca alta iner)' },
      { syntax: '[^1]: Kaynak açıklaması — [link](url)', result: 'Sayfa sonunda kaynak tanımı (zorunlu)' },
      {
        syntax: '<sup><a href="#kaynak-1">1</a></sup>',
        result: 'Manuel üst simge + sayfa içi atlama (HTML)',
      },
    ],
    example: `Hadis metni burada.[^1]

## Kaynaklar

[^1]: Tirmizi, Savm 40 — [Hadise git](/hadisler/1234/slug)`,
    note: '[^1] kullanıyorsanız altta mutlaka [^1]: satırı olmalı. Tanım olmadan numara düz metin kalır.',
  },
  {
    title: 'Görsel',
    rows: [
      { syntax: '![açıklama](/assets/blog/slug.webp)', result: 'Görsel (alt metin = erişilebilirlik)' },
    ],
  },
  {
    title: 'Tablo',
    rows: [
      { syntax: '| Sütun 1 | Sütun 2 |', result: 'Tablo başlığı' },
      { syntax: '| --- | --- |', result: 'Ayırıcı satır (zorunlu)' },
      { syntax: '| hücre | hücre |', result: 'Tablo satırı' },
    ],
  },
  {
    title: 'Kod',
    rows: [
      { syntax: '`satır içi kod`', result: 'Satır içi kod vurgusu' },
      { syntax: '```\\nkod bloğu\\n```', result: 'Çok satırlı kod bloğu' },
    ],
  },
  {
    title: 'HTML (isteğe bağlı)',
    rows: [
      { syntax: '<sup>1</sup>', result: 'Üst simge' },
      { syntax: '<span id="kaynak-1"></span>', result: 'Sayfa içi atlama hedefi' },
      { syntax: '<ol><li>...</li></ol>', result: 'HTML numaralı liste' },
    ],
    note: 'Saf HTML ile başlayan içerik HTML modunda işlenir. Markdown + HTML karışımı da çoğu yerde çalışır.',
  },
];

function GuideTable({ rows }: { rows: GuideRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-gray-50 text-left">
            <th className="px-3 py-2 font-medium text-gray-700 w-[42%]">Yazın</th>
            <th className="px-3 py-2 font-medium text-gray-700">Oluşan</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.syntax} className="border-t border-gray-100">
              <td className="px-3 py-2 font-mono text-amber-900 whitespace-pre-wrap align-top">
                {row.syntax}
              </td>
              <td className="px-3 py-2 text-gray-600 align-top">{row.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BlogMarkdownGuide() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-amber-100 bg-amber-50/40">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium text-amber-900 hover:bg-amber-50/80 transition-colors rounded-lg"
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-2">
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          Markdown yazım kılavuzu
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-5 border-t border-amber-100">
          <p className="text-xs text-gray-600 pt-3">
            Blog editörü Markdown (GFM) destekler. Önizleme ile yayınlanan sayfa aynı şekilde görünür.
            İç linkler <code className="text-amber-800">/hadisler/...</code> ve{' '}
            <code className="text-amber-800">/blog/...</code> ile yazılır.
          </p>

          {SECTIONS.map((section) => (
            <div key={section.title}>
              <h4 className="text-sm font-semibold text-gray-900 mb-2">{section.title}</h4>
              <GuideTable rows={section.rows} />
              {section.example && (
                <pre className="mt-2 p-3 rounded-lg bg-gray-900 text-gray-100 text-xs overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed">
                  {section.example}
                </pre>
              )}
              {section.note && (
                <p className="mt-2 text-xs text-amber-800/90">{section.note}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
