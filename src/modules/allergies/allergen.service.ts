/**
 * Step 8: allergen and diet checks. Deterministic, rule-based, and
 * conservative: an ingredient is only "clear" for an allergy when it is a
 * known single food with no link to that allergen. Anything unknown,
 * packaged or ambiguous is reported, never shown as safe.
 */
import { MATCH_THRESHOLD, resolveFood, type FoodMatch, type NormalisedIngredient } from '@/modules/ingredients/ingredient-normaliser';
import type { AllergenStatus, IngredientSafety, SafetyReport } from '@/types/recipe';
import {
  ALLERGEN_RULES, COMPOUND_WORDS, findAllergenRule, findDietRule, RULES_BY_ID, type AllergenRule, type DietRule,
} from './allergen.rules';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reCache = new Map<string, RegExp>();
/** Whole-word (or whole-phrase) match that also accepts simple plurals. */
const wordRe = (term: string): RegExp => {
  let re = reCache.get(term);
  if (!re) {
    re = new RegExp(`(^|[^a-z])${escape(term.toLowerCase())}(s|es)?([^a-z]|$)`, 'i');
    reCache.set(term, re);
  }
  return re;
};
const has = (text: string, term: string) => wordRe(term).test(text);
const strip = (text: string, phrases: string[]) =>
  phrases.reduce((t, p) => t.replace(new RegExp(`(^|[^a-z])${escape(p.toLowerCase())}(s|es)?(?=[^a-z]|$)`, 'gi'), '$1 '), text);

const lower = (s: string) => String(s ?? '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();

/**
 * Drops the ingredient a line says it replaces: "roasted chickpeas (instead of
 * peanuts)" is about chickpeas, not peanuts. Only these explicit phrases are
 * removed, up to the next comma, semicolon or closing bracket.
 */
const REPLACED_RE = /\b(?:instead of|in place of|replac(?:es|ing)|(?:as )?(?:a |an )?substitute for|rather than|(?:as )?(?:an )?alternative to)\s+[^,;)\]]*/g;
export const stripReplaced = (text: string) => text.replace(REPLACED_RE, ' ').replace(/\s+/g, ' ').trim();

export interface AllergyTarget {
  /** What we show the user, e.g. "Tree nut" or "Kiwi". */
  label: string;
  rule: AllergenRule | null;
  /** For allergies without a rule: the words to look for. */
  customTerms: string[];
}

const singular = (w: string) => w.replace(/ies$/, 'y').replace(/(?<=[^s])s$/, '');

/** Turns the user's allergy list (picked or typed) into checkable targets. */
export function resolveAllergies(allergies: string[]): AllergyTarget[] {
  const seen = new Set<string>();
  const out: AllergyTarget[] = [];
  for (const raw of allergies) {
    const a = String(raw ?? '').trim();
    if (!a || /^none$/i.test(a)) continue;
    const rule = findAllergenRule(a);
    const key = rule ? rule.id : a.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (rule) out.push({ label: rule.label, rule, customTerms: [] });
    else {
      const w = a.toLowerCase();
      out.push({ label: a.charAt(0).toUpperCase() + a.slice(1), rule: null, customTerms: [...new Set([w, singular(w)])] });
    }
  }
  return out;
}

export interface AllergenCheck {
  status: AllergenStatus;
  reason: string;
}

const isCompound = (text: string, match: FoodMatch | null) =>
  Boolean(match?.food?.packaged) || COMPOUND_WORDS.some((w) => has(text, w));

/** Checks one ingredient text against one allergy. */
export function checkAllergen(text: string, target: AllergyTarget, match: FoodMatch | null = null): AllergenCheck {
  const t = stripReplaced(lower(text));
  const m = match ?? resolveFood(text);
  const known = Boolean(m.food) && m.confidence >= MATCH_THRESHOLD;
  const { rule, label } = target;

  if (!rule) {
    const hit = target.customTerms.find((w) => has(t, w) || (m.food && has(m.food.name, w)));
    if (hit) return { status: 'contains', reason: `contains ${hit}` };
    if (isCompound(t, m)) return { status: 'label_check', reason: `packaged ingredient: check the label for ${label.toLowerCase()}` };
    if (!known) return { status: 'unverified', reason: `we couldn't identify this ingredient, so we can't confirm it is free of ${label.toLowerCase()}` };
    return { status: 'clear', reason: '' };
  }

  const freeFrom = rule.freeFrom.find((p) => has(t, p));
  const falseFriend = rule.falseFriends.find((p) => has(t, p));
  // A free-from product ("gluten-free pasta", "vegan butter") isn't a conflict, but brands vary.
  if (freeFrom) {
    return { status: 'label_check', reason: `"${freeFrom}" products vary by brand: check the label says ${label.toLowerCase()}-free with no "may contain" warning` };
  }
  const rest = strip(t, rule.falseFriends);
  const term = rule.terms.find((w) => has(rest, w));
  if (term) return { status: 'contains', reason: `contains ${term}` };
  if (!falseFriend && known && m.food!.allergens.includes(rule.id)) {
    return { status: 'contains', reason: `${m.food!.name} contains ${label.toLowerCase()}` };
  }
  // Label checks look at the full text: "oat milk" or "buckwheat" still need a check even though they aren't the allergen itself.
  const lc = rule.labelCheck.find((l) => has(t, l.term));
  if (lc) return { status: 'label_check', reason: lc.reason };
  if (known && m.food!.mayContain.includes(rule.id)) {
    return { status: 'label_check', reason: `${m.food!.name} can contain ${label.toLowerCase()} depending on the brand or recipe` };
  }
  if (isCompound(t, m)) return { status: 'label_check', reason: `packaged ingredient: recipes vary by brand, so check the label for ${label.toLowerCase()}` };
  if (!known) return { status: 'unverified', reason: `we couldn't identify this ingredient, so we can't confirm it is free of ${label.toLowerCase()}` };
  return { status: 'clear', reason: '' };
}

/** Allergens an ingredient definitely contains (for the "Contains:" line), from our rules, not the model. */
export function detectAllergens(text: string, match: FoodMatch | null = null): string[] {
  const found: string[] = [];
  for (const rule of ALLERGEN_RULES) {
    const r = checkAllergen(text, { label: rule.label, rule, customTerms: [] }, match);
    if (r.status === 'contains') found.push(rule.label);
  }
  return found;
}

export interface DietCheck {
  ok: boolean;
  reason: string;
}

/** Checks one ingredient against a diet (vegetarian, vegan, jain, halal...). */
export function checkDiet(text: string, rule: DietRule, match: FoodMatch | null = null): DietCheck {
  const t = strip(stripReplaced(lower(text)), rule.falseFriends);
  const m = match ?? resolveFood(text);
  const term = rule.forbiddenTerms.find((w) => has(t, w));
  if (term) return { ok: false, reason: `${term} isn't ${rule.label.toLowerCase()}` };
  if (m.food && m.confidence >= 0.8) {
    const tag = m.food.diet.find((d) => rule.forbiddenTags.includes(d));
    if (tag && !rule.falseFriends.some((p) => has(stripReplaced(lower(text)), p))) return { ok: false, reason: `${m.food.name} isn't ${rule.label.toLowerCase()}` };
  }
  return { ok: true, reason: '' };
}

const STATUS_RANK: Record<AllergenStatus, number> = { clear: 0, label_check: 1, unverified: 2, contains: 3 };

export interface SafetyInput {
  ingredients: Pick<NormalisedIngredient, 'name' | 'prep' | 'match'>[];
  allergies: string[];
  diet: string | null;
  modelAllergens?: string[];
}

export function crossContactWarning(labels: string[]): string {
  if (!labels.length) {
    return 'Cooking for someone with a food allergy? Check every label: packaged ingredients and shared kitchen tools can carry traces of allergens.';
  }
  return `Cross-contact: shared pans, boards, fryer oil and packaged ingredients can carry traces of ${labels.join(', ').toLowerCase()}. If an allergy is severe, check every label for "may contain" warnings and clean tools before cooking. LeanMenu can't guarantee a recipe is allergen-free.`;
}

/** Runs every ingredient through the allergy and diet rules and builds the report shown with the recipe. */
export function assessRecipeSafety(input: SafetyInput): SafetyReport {
  const dietRule = findDietRule(input.diet);
  const targets = resolveAllergies([
    ...input.allergies,
    ...(dietRule?.allergens.map((id) => RULES_BY_ID[id].label) ?? []),
  ]);
  const items: IngredientSafety[] = [];
  const conflicts: string[] = [];
  const labelChecks: string[] = [];
  const unverified: string[] = [];
  const detected = new Set<string>();

  for (const ing of input.ingredients) {
    const text = `${ing.name} ${ing.prep ?? ''}`.trim();
    for (const a of detectAllergens(ing.name, ing.match)) detected.add(a);

    let worst: AllergenStatus = 'clear';
    const allergens: string[] = [];
    const reasons: string[] = [];
    for (const target of targets) {
      const r = checkAllergen(text, target, ing.match);
      if (r.status === 'clear') continue;
      allergens.push(target.label);
      reasons.push(`${target.label}: ${r.reason}`);
      if (STATUS_RANK[r.status] > STATUS_RANK[worst]) worst = r.status;
      if (r.status === 'contains') conflicts.push(`"${ing.name}" ${r.reason}, and you avoid ${target.label.toLowerCase()}.`);
      else if (r.status === 'label_check') labelChecks.push(`"${ing.name}": ${r.reason}.`);
      else unverified.push(`"${ing.name}": ${r.reason}.`);
    }
    if (dietRule && !dietRule.allergens.length) {
      const d = checkDiet(text, dietRule, ing.match);
      if (!d.ok) {
        worst = 'contains';
        reasons.push(`${dietRule.label}: ${d.reason}`);
        conflicts.push(`"${ing.name}": ${d.reason}.`);
      }
    }
    items.push({ ingredient: ing.name, status: worst, allergens, reasons });
  }

  // Kosher: no meat and dairy in the same dish.
  if (dietRule?.id === 'kosher') {
    const meat = input.ingredients.find((i) => i.match.food?.diet.some((d) => d === 'meat' || d === 'poultry'));
    const dairy = input.ingredients.find((i) => detectAllergens(i.name, i.match).includes('Dairy'));
    if (meat && dairy) conflicts.push(`"${meat.name}" and "${dairy.name}": kosher recipes don't mix meat and dairy.`);
  }

  const modelFlagged = [...new Set((input.modelAllergens ?? []).map((s) => String(s).trim()).filter(Boolean))];
  const warnings: string[] = [];
  const userLabels = targets.map((t) => t.label);
  for (const flag of modelFlagged) {
    const rule = findAllergenRule(flag) ?? findAllergenRule(singular(flag.toLowerCase()));
    const label = rule?.label ?? flag;
    if (detected.has(label)) continue;
    const isUserAllergy = userLabels.some((l) => l.toLowerCase() === label.toLowerCase());
    const msg = `The recipe writer listed ${label.toLowerCase()} as an allergen, but our checks didn't find it in the ingredients. Treat it as possibly present.`;
    warnings.push(msg);
    if (isUserAllergy) labelChecks.push(msg);
  }

  return {
    verdict: conflicts.length ? 'conflict' : targets.length || dietRule ? 'ok' : 'no_allergies',
    userAllergies: userLabels,
    diet: dietRule?.label ?? null,
    detected: [...detected],
    items,
    conflicts: [...new Set(conflicts)],
    labelChecks: [...new Set(labelChecks)],
    unverified: [...new Set(unverified)],
    modelFlagged,
    warnings,
    crossContactWarning: crossContactWarning(userLabels),
  };
}

/** Quick check of one free-text item (a substitute, a swap) against the user's allergies and diet. */
export function checkText(text: string, allergies: string[], diet: string | null): { status: AllergenStatus; reasons: string[] } {
  const report = assessRecipeSafety({
    ingredients: [{ name: text, prep: '', match: resolveFood(text) }],
    allergies,
    diet,
  });
  const item = report.items[0];
  return { status: item?.status ?? 'clear', reasons: item?.reasons ?? [] };
}
