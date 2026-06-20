export function isHadithPreviewTruncated(hadith: {
  content: string;
  is_truncated?: boolean;
}): boolean {
  if (hadith.is_truncated === true) return true;
  if (hadith.is_truncated === false) return false;
  return hadith.content.endsWith('...');
}

export function hadithPreviewClampClass(lines: 2 | 3 = 3): string {
  return lines === 2 ? 'hadith-preview-clamp hadith-preview-clamp--2' : 'hadith-preview-clamp hadith-preview-clamp--3';
}

export function truncateText(text: string, maxLength: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  return `${trimmed.slice(0, maxLength - 3)}...`;
}

const ABBREV_TOKENS = new Set(['hz', 'sav', 'ra', 'as', 'vs', 'bkz', 'vb', 'pbuh']);

function isAbbreviationPeriod(text: string, periodIndex: number): boolean {
  const before = text.slice(0, periodIndex);
  const match = before.match(/(?:^|[\s("'(\[])([\p{L}\d.]+)$/u);
  if (!match) {
    return false;
  }

  const token = match[1];

  if (/^\d+$/.test(token)) {
    return true;
  }

  const plain = token.replace(/\./g, '').toLowerCase();
  if (ABBREV_TOKENS.has(plain)) {
    return true;
  }

  if (/^(s\.a\.v|r\.a|a\.s)$/i.test(token)) {
    return true;
  }

  return false;
}

function isSentenceBoundary(text: string, index: number): boolean {
  const ch = text[index];
  if (ch !== '.' && ch !== '!' && ch !== '?') {
    return false;
  }

  if (ch === '.' && isAbbreviationPeriod(text, index)) {
    return false;
  }

  const next = text[index + 1] ?? '';
  return (
    next === '' ||
    /\s/.test(next) ||
    next === '"' ||
    next === "'" ||
    next === '»' ||
    next === '”' ||
    next === '’'
  );
}

export function truncateToFirstSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return '';
  }

  for (let i = 0; i < trimmed.length; i++) {
    if (!isSentenceBoundary(trimmed, i)) {
      continue;
    }

    const sentence = trimmed.slice(0, i + 1);
    if (sentence.length < trimmed.length) {
      return `${sentence}...`;
    }
    return sentence;
  }

  return truncateText(trimmed, 200);
}
