/**
 * Step 6 and 7 of the pipeline: clean up ingredient names, quantities and
 * units, then resolve each ingredient against the canonical catalogue with a
 * confidence score. Nothing here trusts the model: an ingredient that can't be
 * matched stays unmatched and is reported, never guessed.
 */
import { ALIASES, FOODS, NOISE_WORDS, type FoodRecord } from './food-data';
import { formatQty, lookupUnit, parseQuantity, toGrams } from './units';

export interface FoodMatch {
  food: FoodRecord | null;
  canonical: string | null;
  /** 1 exact, 0.95 alias, 0.8 found inside a longer name, 0.75 after dropping prep words, 0 none. */
  confidence: number;
  method: 'exact' | 'alias' | 'partial' | 'none';
}

/** Below this, an ingredient is not counted for nutrition. */
export const MATCH_THRESHOLD = 0.7;

export const cleanName = (raw: string): string =>
  String(raw ?? '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[,;:].*$/, '')
    .replace(/[^a-z0-9\s'&/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every name we know, pointing at its catalogue entry. Longest first, so
// "peanut butter" wins over "butter" and "bell pepper" over "pepper".
const MATCH_KEYS: { key: string; canonical: string; re: RegExp }[] = [
  ...Object.keys(FOODS).map((k) => [k, k] as const),
  ...Object.entries(ALIASES),
]
  .sort((a, b) => b[0].length - a[0].length)
  .map(([key, canonical]) => ({ key, canonical, re: new RegExp(`(^|[^a-z])${escape(key)}([^a-z]|$)`) }));

const noise = new Set(NOISE_WORDS);
// Names where a cooking-state word changes the food: "dried chickpeas" vs "cooked
// chickpeas", "roasted chickpeas". Checked before noise words are dropped.
const STATE_WORDS = new Set(['cooked', 'dried', 'dry', 'roasted', 'toasted', 'boiled', 'steamed', 'raw', 'frozen', 'salted', 'unsalted']);
const NOISY_KEYS = MATCH_KEYS.filter(({ key }) => key.split(' ').some((w) => STATE_WORDS.has(w)));
const stripNoise = (s: string) => s.split(' ').filter((w) => w && !noise.has(w)).join(' ');

const singular = (s: string) =>
  s.replace(/\b(\w{3,}?)(ies)\b/g, '$1y').replace(/\b(\w{3,}?[^s])s\b/g, '$1');

const NONE: FoodMatch = { food: null, canonical: null, confidence: 0, method: 'none' };

/** Resolves a free-text ingredient name to a catalogue food. */
export function resolveFood(rawName: string): FoodMatch {
  const name = cleanName(rawName);
  if (!name) return NONE;

  const hit = (canonical: string, confidence: number, method: FoodMatch['method']): FoodMatch => {
    const food = FOODS[canonical] ?? null;
    return food ? { food, canonical, confidence, method } : NONE;
  };

  if (FOODS[name]) return hit(name, 1, 'exact');
  if (ALIASES[name]) return hit(ALIASES[name], 0.95, 'alias');

  for (const { canonical, re } of NOISY_KEYS) {
    if (re.test(name)) return hit(canonical, 0.9, 'partial');
  }

  const stripped = stripNoise(name);
  if (stripped && FOODS[stripped]) return hit(stripped, 0.9, 'exact');
  if (stripped && ALIASES[stripped]) return hit(ALIASES[stripped], 0.9, 'alias');
  const single = singular(stripped);
  if (single && FOODS[single]) return hit(single, 0.9, 'exact');
  if (single && ALIASES[single]) return hit(ALIASES[single], 0.9, 'alias');

  for (const { canonical, re } of MATCH_KEYS) {
    if (re.test(name)) return hit(canonical, 0.8, 'partial');
  }
  for (const { canonical, re } of MATCH_KEYS) {
    if (stripped && re.test(stripped)) return hit(canonical, 0.75, 'partial');
  }
  // "chickpea" when only "chickpeas" is listed.
  for (const plural of single ? [`${single}s`, `${single}es`] : []) {
    if (FOODS[plural]) return hit(plural, 0.85, 'exact');
    if (ALIASES[plural]) return hit(ALIASES[plural], 0.85, 'alias');
  }
  return NONE;
}

/** One ingredient as the model (or a user) sends it. */
export interface RawIngredient {
  name: string;
  amount?: number | string | null;
  unit?: string | null;
  quantity?: string | null;
  prep?: string | null;
  group?: string | null;
}

export interface NormalisedIngredient {
  name: string;
  amount: number | null;
  unit: string;
  qty: string;
  prep: string;
  group: string;
  grams: number | null;
  gramsApprox: boolean;
  gramsReason?: string;
  match: FoodMatch;
}

const tidyName = (s: string) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Cleans one ingredient: numeric amount, known unit, grams, catalogue match. */
export function normaliseIngredient(raw: RawIngredient): NormalisedIngredient {
  let name = String(raw.name ?? '').trim();
  let amount: number | null = null;
  let unit = String(raw.unit ?? '').trim().toLowerCase();

  if (typeof raw.amount === 'number' && Number.isFinite(raw.amount)) {
    amount = raw.amount;
  } else if (typeof raw.amount === 'string' && raw.amount.trim()) {
    const p = parseQuantity(`${raw.amount} ${unit}`);
    amount = p.amount;
    if (p.unit) unit = p.unit;
  }

  // Quantity only in a free-text field ("1 1/2 cups") or inside the name ("2 cloves garlic").
  if (amount === null && raw.quantity) {
    const p = parseQuantity(raw.quantity);
    amount = p.amount;
    unit = p.unit || unit;
  }
  if (amount === null && /^\s*[\d½¼¾⅓⅔]/.test(name)) {
    const p = parseQuantity(name);
    if (p.amount !== null && p.rest) {
      amount = p.amount;
      unit = p.unit || unit;
      name = p.rest;
    }
  }
  if (amount === null && /to taste|as needed/i.test(`${unit} ${raw.quantity ?? ''}`)) unit = 'to taste';
  if (!lookupUnit(unit)) {
    // Unknown unit word: keep it for display, it just can't be converted.
    unit = unit.replace(/\.$/, '');
  }

  const match = resolveFood(name);
  const conv = toGrams(amount, unit, match.food, name);

  return {
    name: tidyName(name),
    amount,
    unit,
    qty: formatQty(amount, unit),
    prep: String(raw.prep ?? '').trim(),
    group: String(raw.group ?? '').trim(),
    grams: conv.grams === null ? null : Math.round(conv.grams * 10) / 10,
    gramsApprox: conv.approx,
    gramsReason: conv.reason,
    match,
  };
}

export const normaliseIngredients = (list: RawIngredient[]): NormalisedIngredient[] =>
  list.filter((i) => i && String(i.name ?? '').trim()).map(normaliseIngredient);

/** Scales amounts (and grams) by a factor, e.g. to change servings. */
export function scaleIngredients(list: NormalisedIngredient[], factor: number): NormalisedIngredient[] {
  if (!Number.isFinite(factor) || factor <= 0 || Math.abs(factor - 1) < 1e-9) return list;
  return list.map((i) => {
    const amount = i.amount === null ? null : i.amount * factor;
    return {
      ...i,
      amount,
      qty: formatQty(amount, i.unit),
      grams: i.grams === null ? null : Math.round(i.grams * factor * 10) / 10,
    };
  });
}
