export function formatNarrator(narrator: string, honorific?: string | null): string {
  if (!narrator || narrator.trim() === '') return narrator;
  if (honorific) return `${narrator.trim()} ${honorific}`;
  return narrator.trim();
}
