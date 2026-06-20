import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { siteConfig } from '../constants/siteConfig';
import { formatNarrator } from './narratorUtils';

export interface HadithPdfItem {
  id?: number;
  content: string;
  narrator: string;
  narrator_honorific?: string | null;
  source?: string | null;
  category_name?: string | null;
}

const PAGE_WIDTH_PT = 595.28;
const PAGE_HEIGHT_PT = 841.89;
const MARGIN_PT = 40;
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - MARGIN_PT * 2;
const CONTENT_HEIGHT_PT = PAGE_HEIGHT_PT - MARGIN_PT * 2;
const CONTENT_WIDTH_PX = 714;
const CANVAS_SCALE = 2;

const LIGHT_SURFACE =
  `width:${CONTENT_WIDTH_PX}px;background:#ffffff;color:#1c1917;font-family:Georgia,'Times New Roman',serif;box-sizing:border-box;`;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch('/pictures/logos/logo.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function buildHadithBlock(hadith: HadithPdfItem, index: number, total: number): string {
  const narrator = formatNarrator(hadith.narrator, hadith.narrator_honorific);
  const meta: string[] = [];
  if (narrator) meta.push(`<strong>Nakleden:</strong> ${escapeHtml(narrator)}`);
  if (hadith.source) meta.push(`<strong>Kaynak:</strong> ${escapeHtml(hadith.source)}`);
  if (hadith.category_name) meta.push(`<strong>Konu:</strong> ${escapeHtml(hadith.category_name)}`);

  const label =
    hadith.id != null
      ? `Hadis #${hadith.id}`
      : total > 1
        ? `${index + 1}. Hadis`
        : 'Hadis-i Şerif';

  return `
    <div data-pdf-block style="${LIGHT_SURFACE}padding-bottom:4px;">
      <article style="margin:0;padding:0 0 24px;border-bottom:1px solid #e7d5b5;">
        <p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#92400e;letter-spacing:0.02em;text-transform:uppercase;">
          ${escapeHtml(label)}
        </p>
        <p style="margin:0 0 14px;font-size:17px;line-height:1.75;color:#1c1917;font-family:Georgia,'Times New Roman',serif;">
          ${escapeHtml(hadith.content)}
        </p>
        ${
          meta.length > 0
            ? `<p style="margin:0;font-size:13px;line-height:1.6;color:#57534e;">${meta.join('<br/>')}</p>`
            : ''
        }
      </article>
    </div>
  `;
}

function buildHeaderBlock(
  logoDataUrl: string | null,
  title: string,
  subtitle?: string
): string {
  const logoBlock = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="" width="52" height="52" style="display:block;width:52px;height:52px;object-fit:contain;" />`
    : `<div style="width:52px;height:52px;border-radius:12px;background:#fef3c7;color:#92400e;text-align:center;line-height:52px;font-size:22px;font-weight:700;">H</div>`;

  return `
    <div data-pdf-block style="${LIGHT_SURFACE}padding-bottom:8px;">
      <header style="margin:0;padding-bottom:20px;border-bottom:2px solid #c2aa63;overflow:hidden;">
        <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;">
          <tr>
            <td style="width:68px;vertical-align:middle;">${logoBlock}</td>
            <td style="vertical-align:middle;padding-left:12px;">
              <h1 style="margin:0;font-size:24px;line-height:1.2;color:#78350f;font-weight:700;">${escapeHtml(siteConfig.name)}</h1>
              <p style="margin:6px 0 0;font-size:14px;color:#78716c;">${escapeHtml(title)}</p>
              ${subtitle ? `<p style="margin:4px 0 0;font-size:12px;color:#a8a29e;">${escapeHtml(subtitle)}</p>` : ''}
            </td>
          </tr>
        </table>
      </header>
    </div>
  `;
}

function buildFooterBlock(): string {
  return `
    <div data-pdf-block style="${LIGHT_SURFACE}padding-top:8px;">
      <footer style="margin:0;padding-top:16px;border-top:1px solid #e7d5b5;font-size:11px;color:#a8a29e;text-align:center;">
        ${escapeHtml(siteConfig.siteUrl)} · ${new Date().toLocaleDateString('tr-TR')}
      </footer>
    </div>
  `;
}

function buildPdfBlocksHtml(
  hadiths: HadithPdfItem[],
  logoDataUrl: string | null,
  title: string,
  subtitle?: string
): string {
  const hadithBlocks = hadiths
    .map((hadith, index) => buildHadithBlock(hadith, index, hadiths.length))
    .join('');

  return buildHeaderBlock(logoDataUrl, title, subtitle) + hadithBlocks + buildFooterBlock();
}

async function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll('img'));
  if (images.length === 0) return;

  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    )
  );
}

function applyLightThemeOnClone(clonedDoc: Document): void {
  const html = clonedDoc.documentElement;
  html.removeAttribute('data-theme');
  html.style.colorScheme = 'only light';
  html.style.background = '#ffffff';

  const body = clonedDoc.body;
  if (body) {
    body.style.background = '#ffffff';
    body.style.color = '#1c1917';
    body.style.colorScheme = 'only light';
  }

  clonedDoc.querySelectorAll('[data-pdf-export], [data-pdf-block]').forEach((node) => {
    if (node instanceof HTMLElement) {
      node.style.background = '#ffffff';
      node.style.colorScheme = 'only light';
    }
  });

  const exportRoot = clonedDoc.querySelector('[data-pdf-export]');
  if (exportRoot instanceof HTMLElement) {
    exportRoot.style.position = 'static';
    exportRoot.style.left = 'auto';
    exportRoot.style.top = 'auto';
    exportRoot.style.zIndex = 'auto';
  }
}

function createRenderContainer(): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.setAttribute('data-pdf-export', 'true');
  wrapper.style.cssText = [
    'position:fixed',
    'top:0',
    'left:0',
    `width:${CONTENT_WIDTH_PX}px`,
    'padding:32px',
    'background:#ffffff',
    'color:#1c1917',
    'color-scheme:only light',
    'box-sizing:border-box',
    'z-index:99999',
    'pointer-events:none',
  ].join(';');
  document.body.appendChild(wrapper);
  return wrapper;
}

async function renderElementToCanvas(element: HTMLElement): Promise<HTMLCanvasElement> {
  const canvas = await html2canvas(element, {
    scale: CANVAS_SCALE,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
    width: element.offsetWidth,
    height: element.offsetHeight,
    onclone: (clonedDoc) => {
      applyLightThemeOnClone(clonedDoc);
    },
  });

  if (canvas.width === 0 || canvas.height === 0) {
    throw new Error('PDF içeriği oluşturulamadı');
  }

  return canvas;
}

function canvasScaledHeightPt(canvas: HTMLCanvasElement): number {
  return canvas.height * (CONTENT_WIDTH_PT / canvas.width);
}

type PageLayoutState = {
  pdf: jsPDF;
  yPt: number;
  pageCount: number;
};

function startNewPage(state: PageLayoutState): void {
  state.pdf.addPage();
  state.pageCount += 1;
  state.yPt = 0;
}

function placeBlockOnPdf(state: PageLayoutState, canvas: HTMLCanvasElement): void {
  const scaledHeight = canvasScaledHeightPt(canvas);
  const imageData = canvas.toDataURL('image/jpeg', 0.92);

  if (scaledHeight <= CONTENT_HEIGHT_PT) {
    if (state.yPt > 0 && state.yPt + scaledHeight > CONTENT_HEIGHT_PT) {
      startNewPage(state);
    }

    state.pdf.addImage(
      imageData,
      'JPEG',
      MARGIN_PT,
      MARGIN_PT + state.yPt,
      CONTENT_WIDTH_PT,
      scaledHeight
    );
    state.yPt += scaledHeight;
    return;
  }

  if (state.yPt > 0) {
    startNewPage(state);
  }

  let offsetY = 0;
  let sliceIndex = 0;

  while (offsetY < scaledHeight) {
    if (sliceIndex > 0) {
      startNewPage(state);
    }

    state.pdf.addImage(
      imageData,
      'JPEG',
      MARGIN_PT,
      MARGIN_PT - offsetY,
      CONTENT_WIDTH_PT,
      scaledHeight
    );

    offsetY += CONTENT_HEIGHT_PT;
    sliceIndex += 1;
  }

  const remainder = scaledHeight % CONTENT_HEIGHT_PT;
  state.yPt = remainder === 0 ? CONTENT_HEIGHT_PT : remainder;
}

export function hadithToPdfItem(h: HadithPdfItem | {
  id?: number;
  content: string;
  narrator: string;
  narrator_honorific?: string | null;
  source?: string | null;
  category_name?: string | null;
}): HadithPdfItem {
  return {
    id: h.id,
    content: h.content,
    narrator: h.narrator,
    narrator_honorific: h.narrator_honorific,
    source: h.source,
    category_name: h.category_name,
  };
}

export async function exportHadithsToPDF(
  hadiths: HadithPdfItem[],
  filename: string,
  options?: { title?: string; subtitle?: string }
): Promise<void> {
  if (hadiths.length === 0) return;

  const logo = await loadLogoDataUrl();
  const title = options?.title ?? (hadiths.length === 1 ? 'Hadis-i Şerif' : 'Hadisler');
  const wrapper = createRenderContainer();

  try {
    wrapper.innerHTML = buildPdfBlocksHtml(hadiths, logo, title, options?.subtitle);
    await waitForImages(wrapper);
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const blocks = Array.from(wrapper.querySelectorAll<HTMLElement>('[data-pdf-block]'));
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const layout: PageLayoutState = { pdf, yPt: 0, pageCount: 1 };

    for (const block of blocks) {
      const canvas = await renderElementToCanvas(block);
      placeBlockOnPdf(layout, canvas);
    }

    pdf.save(`${filename}.pdf`);
  } finally {
    wrapper.remove();
  }
}
