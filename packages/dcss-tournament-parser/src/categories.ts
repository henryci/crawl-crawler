/**
 * Static facts about the 0.35 tournament's categories, gems and gods.
 *
 * Maximum points come from the rules on the tournament index page: every
 * category is worth up to 10,000 points except Streak Length, which "is worth
 * double the usual tournament points, up to 20,000".
 */

export const CATEGORY_IDS = [
  'exploration',
  'piety',
  'unique-harvesting',
  'winning',
  'win-rate',
  'streak-length',
  'nemelex-choice',
  'combo-high-scores',
  'best-high-score',
  'lowest-turncount-win',
  'fastest-real-time-win',
  'ziggurat-diving',
  'gem-collection',
  'banner-collection',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface CategoryDef {
  id: CategoryId;
  /** Label as the site prints it on a player page. */
  label: string;
  /** Individual ranking page. */
  page: string;
  /** Clan ranking page; absent when clans do not have the category. */
  clanPage?: string;
  maxPoints: number;
}

export const CATEGORIES: readonly CategoryDef[] = [
  { id: 'exploration', label: 'Exploration', page: 'exploration.html', clanPage: 'clan-exploration.html', maxPoints: 10_000 },
  { id: 'piety', label: 'Piety', page: 'piety.html', clanPage: 'clan-piety.html', maxPoints: 10_000 },
  { id: 'unique-harvesting', label: 'Unique Harvesting', page: 'unique-harvesting.html', clanPage: 'clan-unique-harvesting.html', maxPoints: 10_000 },
  { id: 'winning', label: 'Winning', page: 'winning.html', clanPage: 'clan-winning.html', maxPoints: 10_000 },
  { id: 'win-rate', label: 'Win Rate', page: 'win-rate.html', maxPoints: 10_000 },
  { id: 'streak-length', label: 'Streak Length', page: 'streak-length.html', clanPage: 'clan-streak-length.html', maxPoints: 20_000 },
  { id: 'nemelex-choice', label: "Nemelex' Choice", page: 'nemelex-choice.html', clanPage: 'clan-nemelex-choice.html', maxPoints: 10_000 },
  { id: 'combo-high-scores', label: 'Combo High Scores', page: 'combo-high-scores.html', clanPage: 'clan-combo-high-scores.html', maxPoints: 10_000 },
  { id: 'best-high-score', label: 'Best High Score', page: 'best-high-score.html', clanPage: 'clan-best-high-score.html', maxPoints: 10_000 },
  { id: 'lowest-turncount-win', label: 'Lowest Turncount Win', page: 'lowest-turncount-win.html', clanPage: 'clan-low-turncount-win.html', maxPoints: 10_000 },
  { id: 'fastest-real-time-win', label: 'Fastest Real Time Win', page: 'fastest-real-time-win.html', clanPage: 'clan-fastest-real-time-win.html', maxPoints: 10_000 },
  { id: 'ziggurat-diving', label: 'Ziggurat Diving', page: 'ziggurat-diving.html', clanPage: 'clan-ziggurat-diving.html', maxPoints: 10_000 },
  { id: 'gem-collection', label: 'Gem Collection', page: 'gem-collection.html', clanPage: 'clan-gem-collection.html', maxPoints: 10_000 },
  { id: 'banner-collection', label: 'Banner Collection', page: 'banner-collection.html', clanPage: 'clan-banner-collection.html', maxPoints: 10_000 },
];

const LABEL_ALIASES: Record<string, CategoryId> = {
  'low turncount win': 'lowest-turncount-win',
};

/** Site label (individual or clan wording) to category id; null for unknown labels such as "Total". */
export function categoryIdFromLabel(label: string): CategoryId | null {
  const key = label.trim().toLowerCase();
  if (LABEL_ALIASES[key]) return LABEL_ALIASES[key];
  const def = CATEGORIES.find((c) => c.label.toLowerCase() === key);
  return def ? def.id : null;
}

/** Gem colour to the branch it comes from, in branch order. */
export const GEM_BRANCHES: Readonly<Record<string, string>> = {
  smoky: 'Dungeon',
  earthy: 'Lair',
  mossy: 'Swamp',
  azure: 'Shoals',
  jade: 'Snake',
  'milky-white': 'Spider',
  starry: 'Slime',
  shimmering: 'Elf',
  shining: 'Vaults',
  ivory: 'Crypt',
  sanguine: 'Tomb',
  midnight: 'Depths',
  prismatic: 'Zot',
};

export const ALL_GEMS: readonly string[] = Object.keys(GEM_BRANCHES);

/** The 17 runes, alphabetical as the site lists them. */
export const ALL_RUNES: readonly string[] = [
  'abyssal', 'barnacled', 'bone', 'dark', 'decaying', 'demonic', 'fiery', 'glowing', 'golden',
  'gossamer', 'icy', 'iron', 'magical', 'obsidian', 'serpentine', 'silver', 'slimy',
];

const GOD_NAMES: Record<string, string> = {
  'wu jian council': 'Wu Jian',
  'wu jian': 'Wu Jian',
  'the shining one': 'The Shining One',
  'shining one': 'The Shining One',
  'tso': 'The Shining One',
  'nemelex': 'Nemelex Xobeh',
  'no god': 'No God',
};

/** One spelling per god across piety lists, banner images and game rows. */
export function normalizeGod(name: string): string {
  const trimmed = name.trim();
  return GOD_NAMES[trimmed.toLowerCase()] ?? trimmed;
}
