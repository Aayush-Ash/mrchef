/**
 * Kitchen quantities: parsing "1 1/2 cups", "½ tsp", "2-3 cloves" and turning
 * them into grams using the catalogue's piece, cup and spoon weights.
 */
import type { FoodRecord } from './food-data';

export type CanonicalUnit =
  | 'g' | 'ml' | 'tsp' | 'tbsp' | 'cup' | 'piece' | 'pinch' | 'dash' | 'handful' | 'can' | 'bunch' | 'to taste';

interface UnitInfo {
  unit: CanonicalUnit;
  /** Multiply the amount by this to get the canonical unit (e.g. kg -> g is 1000). */
  factor: number;
  /** Size word for pieces: small 0.75, large 1.3. */
  size?: number;
}

const U = (unit: CanonicalUnit, factor = 1, size?: number): UnitInfo => ({ unit, factor, size });

const UNIT_WORDS: Record<string, UnitInfo> = {
  g: U('g'), gm: U('g'), gms: U('g'), gr: U('g'), gram: U('g'), grams: U('g'), gramme: U('g'), grammes: U('g'),
  kg: U('g', 1000), kgs: U('g', 1000), kilogram: U('g', 1000), kilograms: U('g', 1000),
  mg: U('g', 0.001), oz: U('g', 28.35), ounce: U('g', 28.35), ounces: U('g', 28.35),
  lb: U('g', 453.6), lbs: U('g', 453.6), pound: U('g', 453.6), pounds: U('g', 453.6),
  ml: U('ml'), millilitre: U('ml'), milliliter: U('ml'), millilitres: U('ml'), milliliters: U('ml'),
  cl: U('ml', 10), dl: U('ml', 100), l: U('ml', 1000), litre: U('ml', 1000), liter: U('ml', 1000), litres: U('ml', 1000), liters: U('ml', 1000),
  'fl oz': U('ml', 29.57),
  tsp: U('tsp'), tsps: U('tsp'), teaspoon: U('tsp'), teaspoons: U('tsp'),
  tbsp: U('tbsp'), tbsps: U('tbsp'), tbs: U('tbsp'), tbl: U('tbsp'), tablespoon: U('tbsp'), tablespoons: U('tbsp'),
  cup: U('cup'), cups: U('cup'),
  piece: U('piece'), pieces: U('piece'), pc: U('piece'), pcs: U('piece'), whole: U('piece'), each: U('piece'), no: U('piece'), nos: U('piece'), unit: U('piece'), units: U('piece'),
  clove: U('piece'), cloves: U('piece'), slice: U('piece'), slices: U('piece'), sprig: U('piece'), sprigs: U('piece'),
  leaf: U('piece'), leaves: U('piece'), stalk: U('piece'), stalks: U('piece'), stick: U('piece'), sticks: U('piece'),
  fillet: U('piece'), fillets: U('piece'),
  small: U('piece', 1, 0.75), medium: U('piece'), large: U('piece', 1, 1.3), 'extra large': U('piece', 1, 1.5),
  inch: U('piece', 1, 0.8), 'inch piece': U('piece', 1, 0.8), 'cm piece': U('piece', 1, 0.35),
  pinch: U('pinch'), pinches: U('pinch'), dash: U('dash'), dashes: U('dash'), handful: U('handful'), handfuls: U('handful'),
  can: U('can'), cans: U('can'), tin: U('can'), tins: U('can'), bunch: U('bunch'), bunches: U('bunch'),
  'to taste': U('to taste'), 'as needed': U('to taste'), 'as required': U('to taste'), 'for garnish': U('to taste'), '': U('piece'),
};

export const lookupUnit = (raw: string): UnitInfo | null => {
  const key = raw.toLowerCase().replace(/\.$/, '').trim();
  return UNIT_WORDS[key] ?? null;
};

const UNICODE_FRACTIONS: Record<string, string> = {
  '½': ' 1/2', '⅓': ' 1/3', '⅔': ' 2/3', '¼': ' 1/4', '¾': ' 3/4', '⅛': ' 1/8', '⅜': ' 3/8', '⅝': ' 5/8', '⅞': ' 7/8', '⅕': ' 1/5',
};

const NUMBER = String.raw`(?:\d+(?:\.\d+)?\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)`;

const toNumber = (s: string): number => {
  const parts = s.trim().split(/\s+/);
  return parts.reduce((sum, p) => {
    if (p.includes('/')) {
      const [n, d] = p.split('/').map(Number);
      return sum + (d ? n / d : 0);
    }
    return sum + Number(p);
  }, 0);
};

export interface ParsedQuantity {
  amount: number | null;
  unit: string;
  /** Whatever followed the quantity (an ingredient name when a whole line was parsed). */
  rest: string;
}

/** Parses "1 1/2 cups", "½ tsp", "2-3 cloves", "200g", "a pinch", "to taste". */
export function parseQuantity(text: string): ParsedQuantity {
  let s = String(text ?? '').trim();
  for (const [k, v] of Object.entries(UNICODE_FRACTIONS)) s = s.split(k).join(v);
  s = s.replace(/\s+/g, ' ').trim();

  if (/^(to taste|as needed|as required|for garnish)/i.test(s)) return { amount: null, unit: 'to taste', rest: s.replace(/^(to taste|as needed|as required|for garnish)\s*/i, '') };
  const article = s.match(/^(a|an|one)\s+(pinch|dash|handful|bunch|can|tin|small|medium|large|clove|slice|sprig)\b\s*(of\s+)?(.*)$/i);
  if (article) return { amount: 1, unit: article[2].toLowerCase(), rest: article[4] };

  const re = new RegExp(String.raw`^(${NUMBER})(?:\s*(?:-|–|to)\s*(${NUMBER}))?\s*(.*)$`);
  const m = s.match(re);
  if (!m) return { amount: null, unit: '', rest: s };
  const low = toNumber(m[1]);
  const high = m[2] ? toNumber(m[2]) : null;
  const amount = high ? (low + high) / 2 : low;
  let rest = m[3] ?? '';

  // Unit: the longest known unit word(s) at the start of the rest.
  const words = rest.split(' ');
  for (let n = Math.min(3, words.length); n >= 1; n--) {
    const candidate = words.slice(0, n).join(' ').replace(/[.,]$/, '');
    if (lookupUnit(candidate) && candidate !== '') {
      rest = words.slice(n).join(' ').replace(/^of\s+/i, '');
      return { amount, unit: candidate.toLowerCase(), rest };
    }
  }
  return { amount, unit: '', rest };
}

export interface GramResult {
  grams: number | null;
  /** True when a typical weight was assumed rather than taken from the food's record. */
  approx: boolean;
  reason?: string;
}

const LIQUID_WORDS = /\b(water|stock|broth|milk|juice|sauce|vinegar|oil|wine|syrup|cream|yogurt|yoghurt|puree)\b/i;

/** Converts an amount in any supported unit to grams for the given food. */
export function toGrams(amount: number | null, unitRaw: string, food: FoodRecord | null, name = ''): GramResult {
  const info = lookupUnit(unitRaw ?? '') ?? null;
  if (amount === null || !Number.isFinite(amount)) {
    if (info?.unit === 'to taste') return { grams: null, approx: false, reason: 'no quantity ("to taste")' };
    return { grams: null, approx: false, reason: 'no quantity given' };
  }
  if (!info) return { grams: null, approx: false, reason: `unknown unit "${unitRaw}"` };
  const qty = amount * info.factor;
  const cupG = food?.cupG;
  const tspG = food?.tspG ?? (cupG ? cupG / 48 : undefined);

  switch (info.unit) {
    case 'g':
      return { grams: qty, approx: false };
    case 'ml': {
      if (cupG) return { grams: (qty * cupG) / 240, approx: false };
      if (LIQUID_WORDS.test(name)) return { grams: qty, approx: true };
      return { grams: null, approx: false, reason: 'volume without a known density' };
    }
    case 'tsp':
      if (tspG) return { grams: qty * tspG, approx: false };
      return { grams: qty * (LIQUID_WORDS.test(name) ? 5 : 3), approx: true };
    case 'tbsp':
      if (tspG) return { grams: qty * tspG * 3, approx: false };
      return { grams: qty * (LIQUID_WORDS.test(name) ? 15 : 9), approx: true };
    case 'cup':
      if (cupG) return { grams: qty * cupG, approx: false };
      if (LIQUID_WORDS.test(name)) return { grams: qty * 240, approx: true };
      return { grams: null, approx: false, reason: 'cup measure without a known cup weight' };
    case 'piece':
      if (food?.pieceG) return { grams: qty * food.pieceG * (info.size ?? 1), approx: Boolean(info.size && info.size !== 1) };
      return { grams: null, approx: false, reason: 'count without a known piece weight' };
    case 'pinch':
      return { grams: qty * 0.36, approx: true };
    case 'dash':
      return { grams: qty * 0.6, approx: true };
    case 'handful':
      return { grams: qty * 30, approx: true };
    case 'can':
      return { grams: qty * 400, approx: true };
    case 'bunch':
      return { grams: qty * 100, approx: true };
    case 'to taste':
      return { grams: null, approx: false, reason: 'no quantity ("to taste")' };
  }
}

const FRACTIONS: [number, string][] = [
  [0.125, '1/8'], [0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4'],
];

/** Formats 1.5 as "1 1/2", 0.33 as "1/3"; grams and millilitres as whole numbers. */
export function formatAmount(amount: number, unit: string): string {
  const info = lookupUnit(unit);
  if (info && (info.unit === 'g' || info.unit === 'ml') && info.factor === 1) {
    return String(amount >= 10 ? Math.round(amount / 5) * 5 : Math.round(amount));
  }
  const whole = Math.floor(amount + 1e-9);
  const frac = amount - whole;
  if (frac < 0.06) return String(whole || amount.toFixed(2).replace(/0+$/, '').replace(/\.$/, ''));
  if (frac > 0.94) return String(whole + 1);
  const [, label] = FRACTIONS.reduce((best, cur) => (Math.abs(cur[0] - frac) < Math.abs(best[0] - frac) ? cur : best));
  return whole ? `${whole} ${label}` : label;
}

/** "1 1/2 tbsp", "200 g", "2 medium", "to taste". */
export function formatQty(amount: number | null, unit: string): string {
  const u = (unit ?? '').trim();
  if (amount === null) return u || 'to taste';
  const a = formatAmount(amount, u);
  return u ? `${a} ${u}` : a;
}
