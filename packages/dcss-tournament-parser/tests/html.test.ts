import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  linkedItems,
  parseColumn,
  parseDuration,
  parseNumber,
  parseTable,
  slugFromHref,
  splitList,
  stripComments,
} from '../src/html.js';
import { normalizeGod } from '../src/categories.js';

describe('html helpers', () => {
  it('parses numbers with commas and treats a dash as no result', () => {
    expect(parseNumber('15,609,001')).toBe(15_609_001);
    expect(parseNumber('12.16')).toBe(12.16);
    expect(parseNumber('-')).toBeNull();
    expect(parseNumber('')).toBeNull();
  });

  it('converts durations both ways', () => {
    expect(parseDuration('01:43:28')).toBe(6208);
    expect(formatDuration(5556)).toBe('01:32:36');
  });

  it('strips a (max N) suffix from headers and keeps the max', () => {
    expect(parseColumn('Exploration (max 102)')).toEqual({ name: 'Exploration', max: 102 });
    expect(parseColumn('Overall Score')).toEqual({ name: 'Overall Score' });
  });

  it('splits lists ending in ", and x" or with no "and"', () => {
    expect(splitList('Agnes, Boris, and 3 ghosts')).toEqual(['Agnes', 'Boris', '3 ghosts']);
    expect(splitList('Makhleb, Okawaru, the Shining One')).toEqual(['Makhleb', 'Okawaru', 'the Shining One']);
    expect(splitList('-')).toEqual([]);
  });

  it('normalises god spellings from piety lists and banner images', () => {
    expect(normalizeGod('Wu Jian Council')).toBe('Wu Jian');
    expect(normalizeGod('the Shining One')).toBe('The Shining One');
    expect(normalizeGod('The Shining One')).toBe('The Shining One');
    expect(normalizeGod('Trog')).toBe('Trog');
  });

  it('takes slugs from player and clan hrefs', () => {
    expect(slugFromHref('https://crawl.develz.org/tournament/0.35/players/themeinteam.html')).toBe('themeinteam');
    expect(slugFromHref('https://crawl.develz.org/tournament/0.35/clans/onion-delvers-henryci.html')).toBe('onion-delvers-henryci');
    expect(slugFromHref('https://example.org/other.html')).toBeNull();
  });

  it('strips comments, including the Points <!-- header', () => {
    expect(stripComments('<th>Points <!--<th>Notes</th>--></th>')).toBe('<th>Points </th>');
  });

  it('tolerates a <td> closed by </th> and rows that are never closed', () => {
    const table = parseTable(
      '<table><thead><tr><th>#</th><th>Player</th><th>Score</th></tr></thead>' +
        '<tr><th>1</th><td><a href="/players/a.html">A</a></th><td>10</td>' +
        '<tr><th>2</th><td><a href="/players/b.html">B</a></td><td>5</th></table>',
    );
    expect(table.columns.map((c) => c.name)).toEqual(['#', 'Player', 'Score']);
    expect(table.rows.map((r) => r.map((c) => c.text))).toEqual([
      ['1', 'A', '10'],
      ['2', 'B', '5'],
    ]);
  });

  it('reads linked items with bold state and a trailing note', () => {
    const items = linkedItems('<li><b><a href="m1">DESu</a></b> (rrcipolla)</li><li><a href="m2">CoSu</a> (rrcipolla)</li>');
    expect(items).toEqual([
      { text: 'DESu', href: 'm1', bold: true, note: 'rrcipolla', record: undefined },
      { text: 'CoSu', href: 'm2', bold: false, note: 'rrcipolla', record: undefined },
    ]);
    expect(linkedItems('<li><b><a href="m3">VSHs</a> (Hs high score)</b> (tswn)</li>')).toEqual([
      { text: 'VSHs', href: 'm3', bold: true, record: 'Hs high score', note: 'tswn' },
    ]);
  });
});
