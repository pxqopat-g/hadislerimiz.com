import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { siteConfig } from '../constants/siteConfig';
import type { ReligiousDate } from '../types/api';
import {
  getCalendarDays,
  getEventColorHex,
  getEventsForDay,
  MONTH_NAMES_TR,
  WEEKDAY_NAMES_TR,
  toDateKey,
  type ReligiousDateType,
} from './calendarUtils';

const CONTENT_WIDTH_PX = 714;
const CANVAS_SCALE = 2;
const PAGE_WIDTH_PT = 595.28;
const PAGE_HEIGHT_PT = 841.89;
const MARGIN_PT = 36;
const CONTENT_WIDTH_PT = PAGE_WIDTH_PT - MARGIN_PT * 2;
const CONTENT_HEIGHT_PT = PAGE_HEIGHT_PT - MARGIN_PT * 2;

const LIGHT_SURFACE =
  `width:${CONTENT_WIDTH_PX}px;background:#ffffff;color:#1c1917;font-family:Georgia,'Times New Roman',serif;box-sizing:border-box;`;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function eventTypeKey(type: ReligiousDate['type']): ReligiousDateType {
  return type;
}

function buildMonthGridHtml(year: number, month: number, events: ReligiousDate[]): string {
  const days = getCalendarDays(year, month);
  const todayKey = toDateKey(new Date());

  const weekdayHeaders = WEEKDAY_NAMES_TR.map(
    (d) =>
      `<div style="text-align:center;font-size:11px;font-weight:600;color:#78716c;padding:6px 2px;">${d}</div>`
  ).join('');

  const cells = days
    .map((day) => {
      if (!day) {
        return `<div style="min-height:72px;"></div>`;
      }

      const key = toDateKey(day);
      const dayEvents = getEventsForDay(day, events);
      const isToday = key === todayKey;
      const eventColors = dayEvents.length > 0 ? getEventColorHex(eventTypeKey(dayEvents[0].type)) : null;

      const cellStyle = [
        'min-height:72px',
        'border:1px solid #e7d5b5',
        'border-radius:8px',
        'padding:4px',
        'box-sizing:border-box',
        eventColors ? `background:${eventColors.bg}` : 'background:#fffdf8',
        eventColors ? `border-color:${eventColors.border}` : '',
        isToday ? 'outline:2px solid #d97706;outline-offset:-1px' : '',
      ]
        .filter(Boolean)
        .join(';');

      const dayNumStyle = [
        'font-size:11px',
        'font-weight:600',
        'margin-bottom:4px',
        isToday ? 'color:#b45309' : eventColors ? `color:${eventColors.text}` : 'color:#44403c',
      ].join(';');

      const eventLines = dayEvents
        .slice(0, 2)
        .map((ev) => {
          const c = getEventColorHex(eventTypeKey(ev.type));
          return `<p style="margin:0 0 2px;font-size:9px;line-height:1.25;color:${c.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(ev.name)}">${escapeHtml(ev.name)}</p>`;
        })
        .join('');

      const more =
        dayEvents.length > 2
          ? `<p style="margin:0;font-size:9px;color:#78716c;">+${dayEvents.length - 2}</p>`
          : '';

      return `
        <div style="${cellStyle}">
          <div style="${dayNumStyle}">${day.getDate()}</div>
          ${eventLines}
          ${more}
        </div>
      `;
    })
    .join('');

  return `
    <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-bottom:4px;">
      ${weekdayHeaders}
    </div>
    <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;">
      ${cells}
    </div>
  `;
}

function buildYearGridHtml(year: number, events: ReligiousDate[]): string {
  const months = Array.from({ length: 12 }, (_, month) => {
    const days = getCalendarDays(year, month);
    const dots = days
      .map((day) => {
        if (!day) return `<div style="height:10px;"></div>`;
        const dayEvents = getEventsForDay(day, events);
        const dotColor =
          dayEvents.length > 0 ? getEventColorHex(eventTypeKey(dayEvents[0].type)).dot : 'transparent';
        return `<div style="height:10px;display:flex;align-items:center;justify-content:center;"><span style="width:6px;height:6px;border-radius:9999px;background:${dotColor};"></span></div>`;
      })
      .join('');

    return `
      <div style="border:1px solid #e7d5b5;border-radius:8px;padding:8px;background:#fffdf8;">
        <p style="margin:0 0 6px;text-align:center;font-size:12px;font-weight:600;color:#92400e;">${MONTH_NAMES_TR[month]}</p>
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:1px;">${dots}</div>
      </div>
    `;
  }).join('');

  return `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;">${months}</div>`;
}

function buildDocumentHtml(title: string, subtitle: string, bodyHtml: string): string {
  return `
    <div data-pdf-block style="${LIGHT_SURFACE}padding:24px;">
      <header style="margin:0 0 20px;padding-bottom:16px;border-bottom:2px solid #c2aa63;text-align:center;">
        <h1 style="margin:0;font-size:22px;color:#78350f;">${escapeHtml(siteConfig.name)}</h1>
        <p style="margin:8px 0 0;font-size:18px;font-weight:600;color:#92400e;">${escapeHtml(title)}</p>
        <p style="margin:4px 0 0;font-size:12px;color:#78716c;">${escapeHtml(subtitle)}</p>
      </header>
      ${bodyHtml}
      <footer style="margin-top:20px;padding-top:12px;border-top:1px solid #e7d5b5;font-size:10px;color:#a8a29e;text-align:center;">
        ${escapeHtml(siteConfig.siteUrl)} · ${new Date().toLocaleDateString('tr-TR')}
      </footer>
    </div>
  `;
}

function createRenderContainer(widthPx = CONTENT_WIDTH_PX): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.setAttribute('data-pdf-export', 'true');
  wrapper.style.cssText = [
    'position:fixed',
    'top:0',
    'left:0',
    `width:${widthPx}px`,
    'padding:0',
    'background:#ffffff',
    'color:#1c1917',
    'color-scheme:only light',
    'z-index:99999',
    'pointer-events:none',
  ].join(';');
  document.body.appendChild(wrapper);
  return wrapper;
}

async function renderToPdf(html: string, filename: string, orientation: 'portrait' | 'landscape'): Promise<void> {
  const pageWidth = orientation === 'landscape' ? PAGE_HEIGHT_PT : PAGE_WIDTH_PT;
  const pageHeight = orientation === 'landscape' ? PAGE_WIDTH_PT : PAGE_HEIGHT_PT;
  const contentWidth = pageWidth - MARGIN_PT * 2;
  const contentHeight = pageHeight - MARGIN_PT * 2;

  const wrapper = createRenderContainer();
  try {
    wrapper.innerHTML = html;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const block = wrapper.querySelector('[data-pdf-block]') as HTMLElement | null;
    if (!block) throw new Error('PDF içeriği oluşturulamadı');

    const canvas = await html2canvas(block, {
      scale: CANVAS_SCALE,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: block.offsetWidth,
      height: block.offsetHeight,
      onclone: (doc) => {
        doc.documentElement.removeAttribute('data-theme');
      },
    });

    const scaledHeight = canvas.height * (contentWidth / canvas.width);
    const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4' });
    const imageData = canvas.toDataURL('image/jpeg', 0.92);

    if (scaledHeight <= contentHeight) {
      pdf.addImage(imageData, 'JPEG', MARGIN_PT, MARGIN_PT, contentWidth, scaledHeight);
    } else {
      let offsetY = 0;
      let page = 0;
      while (offsetY < scaledHeight) {
        if (page > 0) pdf.addPage();
        pdf.addImage(imageData, 'JPEG', MARGIN_PT, MARGIN_PT - offsetY, contentWidth, scaledHeight);
        offsetY += contentHeight;
        page += 1;
      }
    }

    pdf.save(`${filename}.pdf`);
  } finally {
    wrapper.remove();
  }
}

function openPrintWindow(html: string, title: string): void {
  const printWindow = window.open('', '_blank', 'noopener,noreferrer');
  if (!printWindow) return;

  printWindow.document.write(`<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { margin: 12mm; }
    body { margin: 0; background: #fff; color: #1c1917; font-family: Georgia, 'Times New Roman', serif; }
  </style>
</head>
<body>${html}</body>
</html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.onload = () => {
    printWindow.print();
    printWindow.close();
  };
}

export async function exportMonthCalendarPdf(
  year: number,
  month: number,
  events: ReligiousDate[]
): Promise<void> {
  const title = `${MONTH_NAMES_TR[month]} ${year}`;
  const html = buildDocumentHtml(
    'Dini Günler Takvimi',
    title,
    buildMonthGridHtml(year, month, events)
  );
  await renderToPdf(html, `dini_gunler_${year}_${String(month + 1).padStart(2, '0')}`, 'portrait');
}

export async function exportYearCalendarPdf(year: number, events: ReligiousDate[]): Promise<void> {
  const html = buildDocumentHtml(
    'Dini Günler Takvimi',
    `${year} Yılı — Yıllık Özet`,
    buildYearGridHtml(year, events)
  );
  await renderToPdf(html, `dini_gunler_${year}_yillik`, 'landscape');
}

export function printMonthCalendar(year: number, month: number, events: ReligiousDate[]): void {
  const title = `${MONTH_NAMES_TR[month]} ${year}`;
  const html = buildDocumentHtml(
    'Dini Günler Takvimi',
    title,
    buildMonthGridHtml(year, month, events)
  );
  openPrintWindow(html, title);
}

export function printYearCalendar(year: number, events: ReligiousDate[]): void {
  const title = `${year} Yılı — Yıllık Özet`;
  const html = buildDocumentHtml('Dini Günler Takvimi', title, buildYearGridHtml(year, events));
  openPrintWindow(html, title);
}
