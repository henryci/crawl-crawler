/**
 * Low-level helpers for the tournament site's HTML.
 *
 * The pages are generated tables, but rows are not always well formed: cells
 * are sometimes closed with the wrong tag and banner rows open a new `<tr>`
 * instead of closing the last one. So tables are split on opening tags
 * (`<tr`, `<td`, `<th`) rather than relying on matched close tags.
 */

export interface Cell {
  /** Raw inner HTML of the cell (comments already stripped). */
  html: string;
  /** Visible text, entities decoded and whitespace collapsed. */
  text: string;
  /** `href` of every link in the cell, in order. */
  links: string[];
  /** `alt` of every image in the cell, in order. */
  imgAlts: string[];
  /** Text of every `<b>`/`<strong>` element in the cell. */
  bold: string[];
}

export interface Column {
  /** Header text with any `(max N)` suffix removed. */
  name: string;
  /** The `N` of a `(max N)` suffix, when present. */
  max?: number;
}

export interface Table {
  columns: Column[];
  rows: Cell[][];
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

export function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?(-->|$)/g, '');
}

/** Visible text of an HTML fragment. */
export function textOf(html: string): string {
  return decodeEntities(
    html
      .replace(/<wbr\s*\/?>|&shy;/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' '),
  ).trim();
}

function attrValues(html: string, tag: string, attr: string): string[] {
  const out: string[] = [];
  const tagRe = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
  const attrRe = new RegExp(`\\s${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  for (const m of html.matchAll(tagRe)) {
    const a = attrRe.exec(m[0]);
    if (a) out.push(decodeEntities(a[1] ?? a[2] ?? a[3] ?? ''));
  }
  return out;
}

function boldTexts(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<(b|strong)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = textOf(m[2]);
    if (t) out.push(t);
  }
  return out;
}

export function makeCell(html: string): Cell {
  return {
    html,
    text: textOf(html),
    links: attrValues(html, 'a', 'href'),
    imgAlts: attrValues(html, 'img', 'alt'),
    bold: boldTexts(html),
  };
}

/** Header text to a column: `Exploration (max 102)` -> `{name: 'Exploration', max: 102}`. */
export function parseColumn(text: string): Column {
  const m = /^(.*?)\s*\(max\s+([\d,]+)\)\s*$/i.exec(text);
  if (m) return { name: m[1].trim(), max: parseNumber(m[2]) ?? undefined };
  return { name: text.trim() };
}

function splitCells(rowHtml: string): string[] {
  const parts = rowHtml.split(/<t[dh]\b[^>]*>/i);
  // Everything before the first cell opening tag is the rest of the <tr> tag.
  return parts.slice(1).map((p) => p.replace(/<\/t[dhr]>\s*$/i, '').replace(/<\/t[dhr]>/gi, ''));
}

/** Split one `<table>` element's HTML into columns and body rows. */
export function parseTable(tableHtml: string): Table {
  const html = stripComments(tableHtml);
  const theadMatch = /<thead\b[^>]*>([\s\S]*?)<\/thead>/i.exec(html);
  let headerCells: string[] = [];
  let body = html;
  if (theadMatch) {
    const firstRow = theadMatch[1].split(/<tr\b[^>]*>/i).find((r) => /<t[dh]\b/i.test(r)) ?? '';
    headerCells = splitCells(firstRow);
    body = html.slice(0, theadMatch.index) + html.slice(theadMatch.index + theadMatch[0].length);
  }
  const rowChunks = body
    .replace(/<\/?tbody\b[^>]*>/gi, '')
    .replace(/<\/table>[\s\S]*$/i, '')
    .split(/<tr\b[^>]*>/i)
    .slice(1);
  let rows = rowChunks.map(splitCells).filter((cells) => cells.length > 0);
  if (!theadMatch && rows.length > 0) {
    headerCells = rows[0];
    rows = rows.slice(1);
  }
  return {
    columns: headerCells.map((c) => parseColumn(textOf(c))),
    rows: rows.map((cells) => cells.map(makeCell)),
  };
}

/** Every `<table>` on a page, in document order, with the nearest preceding heading. */
export function extractTables(html: string): Array<Table & { heading: string | null; caption: string | null }> {
  const clean = stripComments(html);
  const out: Array<Table & { heading: string | null; caption: string | null }> = [];
  const re = /<table\b[\s\S]*?<\/table>/gi;
  for (const m of clean.matchAll(re)) {
    const before = clean.slice(0, m.index);
    const headings = [...before.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)];
    const heading = headings.length > 0 ? textOf(headings[headings.length - 1][1]) : null;
    const cap = /<caption\b[^>]*>([\s\S]*?)<\/caption>/i.exec(m[0]);
    out.push({ ...parseTable(m[0]), heading, caption: cap ? textOf(cap[1]) : null });
  }
  return out;
}

/** Index of the column whose name matches, case-insensitive. -1 when absent. */
export function columnIndex(table: Table, ...names: string[]): number {
  const norm = (s: string): string => s.toLowerCase().replace(/\s+/g, '');
  const wanted = names.map(norm);
  return table.columns.findIndex((c) => wanted.includes(norm(c.name)));
}

export function requireColumn(table: Table, ...names: string[]): number {
  const i = columnIndex(table, ...names);
  if (i < 0) {
    throw new Error(`Column ${names.join(' / ')} not found in [${table.columns.map((c) => c.name).join(', ')}]`);
  }
  return i;
}

/** True when a cell means "no result". */
export function isDash(text: string): boolean {
  const t = text.trim();
  return t === '' || t === '-' || t === '–' || t === '—';
}

/** `1,234` -> 1234; dash or empty -> null. */
export function parseNumber(text: string): number | null {
  if (isDash(text)) return null;
  const n = Number(text.replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

/** `01:43:28` -> 6208 seconds. */
export function parseDuration(text: string): number | null {
  if (isDash(text)) return null;
  const parts = text.trim().split(':').map((p) => Number(p));
  if (parts.length < 2 || parts.some((p) => !Number.isFinite(p))) return null;
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

/** 6208 seconds -> `01:43:28`. */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

/**
 * Split a list cell: `a, b, and c` -> `['a', 'b', 'c']`. Lists end in
 * `..., and x` or have no `and` at all; only a leading `and ` on the last item
 * is removed.
 */
export function splitList(text: string): string[] {
  if (isDash(text)) return [];
  const items = text
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (items.length > 0) {
    items[items.length - 1] = items[items.length - 1].replace(/^and\s+/i, '');
  }
  // A two-item list may read "a and b".
  if (items.length === 1 && / and /.test(items[0])) {
    return items[0].split(/ and /).map((s) => s.trim());
  }
  return items;
}

/** Last path segment of a player or clan URL without `.html`, lowercased. */
export function slugFromHref(href: string | undefined): string | null {
  if (!href) return null;
  const m = /\/(?:players|clans)\/([^/]+?)\.html?$/i.exec(href.trim());
  return m ? decodeURIComponent(m[1]).toLowerCase() : null;
}

export function lastUpdated(html: string): string | null {
  const m = /Last updated\s+([^<]*?)\s*UTC/i.exec(html);
  return m ? `${m[1].trim()} UTC` : null;
}

export interface LinkedItem {
  text: string;
  href: string;
  bold: boolean;
  /** A `(Hs high score)` style note inside the bold, without the parentheses. */
  record?: string;
  /** Text in parentheses straight after the link, e.g. a player name. */
  note?: string;
}

/**
 * Links in a cell with their bold state and any parenthesised note after
 * them. Combo cells read `<b><a href=M>DESu</a></b> (rrcipolla)` or, for a
 * game that also holds a background record,
 * `<b><a href=M>VSHs</a> (Hs high score)</b> (tswn)`.
 */
export function linkedItems(html: string): LinkedItem[] {
  const out: LinkedItem[] = [];
  const re =
    /(<(?:b|strong)\b[^>]*>\s*)?<a\b[^>]*href\s*=\s*"([^"]*)"[^>]*>([\s\S]*?)<\/a>(?:\s*\(([^)<]*high score)\))?(?:\s*<\/(?:b|strong)>)?(?:\s*\(([^)<]*)\))?/gi;
  for (const m of html.matchAll(re)) {
    const inner = m[3];
    out.push({
      text: textOf(inner),
      href: decodeEntities(m[2]),
      bold: Boolean(m[1]) || /<(b|strong)\b/i.test(inner),
      record: m[4] !== undefined ? textOf(m[4]) : undefined,
      note: m[5] !== undefined ? textOf(m[5]) : undefined,
    });
  }
  return out;
}
