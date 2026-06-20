const HTML_TAG_PATTERN =
  /<(p|h[1-6]|ul|ol|li|div|br|img|strong|em|blockquote|table|thead|tbody|tr|th|td|hr|a)\b/i;

const ESCAPED_HTML_PATTERN =
  /&lt;(p|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|hr|blockquote|a|img|strong|em)\b/i;

const MARKDOWN_PATTERN = /^#{1,6}\s|^\*\*|^-\s|^\d+\.\s|\[.+\]\([^)]+\)|^---$/m;

export function containsEscapedHtml(content: string): boolean {
  return ESCAPED_HTML_PATTERN.test(content);
}

export function decodeHtmlEntities(text: string): string {
  if (typeof document === 'undefined') {
    return text
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"');
  }

  const textarea = document.createElement('textarea');
  textarea.innerHTML = text;
  return textarea.value;
}

/** Quill editörüne yapıştırılan kaçışlanmış HTML'i gerçek HTML'e çevirir. */
export function repairQuillEscapedHtml(content: string): string {
  if (!containsEscapedHtml(content)) {
    return content;
  }

  if (typeof document === 'undefined') {
    return decodeHtmlEntities(content);
  }

  const doc = new DOMParser().parseFromString(content, 'text/html');
  const parts: string[] = [];

  for (const node of Array.from(doc.body.childNodes)) {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      continue;
    }

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'p') {
      const html = el.innerHTML.trim();
      if (!html || html === '<br>') {
        continue;
      }
      if (containsEscapedHtml(html)) {
        parts.push(decodeHtmlEntities(html));
      } else {
        parts.push(`<p>${html}</p>`);
      }
      continue;
    }

    parts.push(el.outerHTML);
  }

  return parts.join('\n');
}

/** Tam HTML belgesinden veya parçadan gövde içeriğini çıkarır. */
export function extractArticleHtml(html: string): string {
  const trimmed = html.trim();
  if (!trimmed) {
    return '';
  }

  if (typeof document !== 'undefined') {
    const doc = new DOMParser().parseFromString(trimmed, 'text/html');
    const bodyHtml = doc.body.innerHTML.trim();
    if (bodyHtml) {
      return bodyHtml;
    }
  }

  const bodyMatch = trimmed.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (bodyMatch) {
    return bodyMatch[1].trim();
  }

  return trimmed;
}

export function convertInlineMarkdownToHtml(text: string): string {
  return text
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>');
}

/** `<p>**kalın** metin</p>` gibi HTML sarmalayıcı içindeki markdown'ı ayırır. */
export function unwrapMarkdownInHtmlParagraph(content: string): string | null {
  const trimmed = content.trim();
  const match = trimmed.match(/^<p(?:\s[^>]*)?>([\s\S]*)<\/p>$/i);
  if (!match) {
    return null;
  }

  const inner = match[1].trim();
  if (!inner || inner === '<br>' || inner === '<br/>') {
    return null;
  }

  if (/<(?:strong|em|a|ul|ol|li|h[1-6]|img|table|blockquote)\b/i.test(inner)) {
    return null;
  }

  if (/\*\*[^*]+\*\*/.test(inner) || /^#{1,6}\s/m.test(inner) || /^-\s/m.test(inner)) {
    return inner;
  }

  return null;
}

export function prepareHtmlForDisplay(html: string): string {
  return convertInlineMarkdownToHtml(html);
}

export function isMarkdownContent(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) {
    return true;
  }

  if (containsEscapedHtml(trimmed)) {
    return false;
  }

  if (trimmed.startsWith('<') && HTML_TAG_PATTERN.test(trimmed)) {
    return false;
  }

  return MARKDOWN_PATTERN.test(trimmed);
}

export function isHtmlContent(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed) {
    return false;
  }

  if (containsEscapedHtml(trimmed)) {
    return true;
  }

  return trimmed.startsWith('<') || HTML_TAG_PATTERN.test(trimmed);
}

export type BlogContentFormat = 'html' | 'markdown';

export function normalizeBlogContent(content: string): {
  format: BlogContentFormat;
  content: string;
} {
  const trimmed = content.trim();
  if (!trimmed) {
    return { format: 'markdown', content: '' };
  }

  const unwrappedMarkdown = unwrapMarkdownInHtmlParagraph(trimmed);
  if (unwrappedMarkdown) {
    return { format: 'markdown', content: unwrappedMarkdown };
  }

  if (containsEscapedHtml(trimmed)) {
    return { format: 'html', content: prepareHtmlForDisplay(repairQuillEscapedHtml(trimmed)) };
  }

  if (isMarkdownContent(trimmed)) {
    return { format: 'markdown', content: trimmed };
  }

  if (isHtmlContent(trimmed)) {
    return { format: 'html', content: prepareHtmlForDisplay(trimmed) };
  }

  return { format: 'markdown', content: trimmed };
}

/** Editörde gösterim ve kayıt öncesi içeriği düzeltir. */
export function prepareBlogContentForStorage(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) {
    return '';
  }

  if (containsEscapedHtml(trimmed)) {
    return repairQuillEscapedHtml(trimmed);
  }

  return trimmed;
}
