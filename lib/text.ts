/** Pure text helpers shared by the server and the browser (no Node-only imports). */
export interface Page { page?: number; text: string }

/**
 * Rebuilds page text from positioned PDF text items. Many PDFs store words as separate letters or fragments;
 * joining them all with spaces produced "C P r o g r a m m i n g". A space is added only where there is a visible gap,
 * and a line break where the baseline changes.
 */
export function joinTextItems(items: any[]): string {
  let out = "", lastY: number | null = null, lastEnd: number | null = null, lastSize = 10;
  for (const it of items) {
    if (typeof it?.str !== "string" || !it.str.length) continue;
    const t = it.transform ?? [1, 0, 0, 1, 0, 0]; const x = t[4], y = t[5];
    const size = Math.hypot(t[2], t[3]) || it.height || lastSize; const w = typeof it.width === "number" ? it.width : 0;
    if (lastY === null) out += it.str;
    else if (Math.abs(y - lastY) > Math.max(size, lastSize) * 0.5) out += "\n" + it.str;
    else {
      const gap = lastEnd === null || !w ? size : x - lastEnd;
      const needSpace = gap > Math.min(size, lastSize) * 0.17 && !/\s$/.test(out) && !/^\s/.test(it.str);
      out += (needSpace ? " " : "") + it.str;
    }
    lastY = y; lastEnd = w ? x + w : null; lastSize = size;
  }
  return despace(out.replace(/[ \t]+/g, " ").split("\n").map(l => l.trim()).filter(Boolean).join("\n"));
}

/** Share of words that are a single letter: ordinary prose is well under 15%; letter-spaced text is far above. */
export function letterSpacedRatio(text: string): number {
  const words = text.split(/\s+/).filter(w => /\p{L}/u.test(w)); if (words.length < 20) return 0;
  return words.filter(w => /^\p{L}$/u.test(w)).length / words.length;
}
/** Last resort for text that is still letter-spaced: glue runs of single letters back into words. */
export function despace(text: string): string {
  if (letterSpacedRatio(text) < 0.35) return text;
  return text.split("\n").map(line => line.replace(/(?:^|(?<=\s))((?:\p{L}{1,2} ){2,}\p{L}{1,2})(?=\s|$)/gu, m => m.replace(/ /g, ""))).join("\n");
}
export const looksGarbled = (text: string) => letterSpacedRatio(text) >= 0.35;

export function chunkPages(pages: Page[], size = 1100, overlap = 150) {
  const out: { i: number; page?: number; text: string }[] = []; let i = 0;
  for (const p of pages) {
    // Keep line breaks: headings and table-of-contents lines are how chapters are recognised later.
    const t = p.text.replace(/[ \t\f\v\r]+/g, " ").replace(/ ?\n[\s]*/g, "\n").trim(); let pos = 0;
    while (pos < t.length) {
      let end = Math.min(t.length, pos + size);
      if (end < t.length) { const sp = t.lastIndexOf(" ", end); if (sp > pos + size * 0.6) end = sp; }
      const piece = t.slice(pos, end).trim(); if (piece.length > 30) out.push({ i: i++, page: p.page, text: piece });
      if (end >= t.length) break; pos = Math.max(end - overlap, pos + 1);
    }
  }
  return out;
}
