import { NextResponse } from 'next/server';
import { z } from 'zod';
import { notFound } from '@/lib/errors';
import { readJson, route } from '@/lib/http';
import { buildRecipePrompt, RECIPE_SYSTEM } from '@/modules/ai/prompts';
import { createProvider } from '@/modules/ai/router';
import { deriveHealthTargets } from '@/modules/nutrition/health-targets';
import { AiRecipeSchema, describeIssues, RECIPE_JSON_SCHEMA } from '@/modules/recipes/recipe.schema';
import { verifyRecipe } from '@/modules/recipes/recipe.verify';
import { mergeConstraints } from '@/modules/users/profile.service';

export const maxDuration = 600;

const Body = z.object({
  providers: z.array(z.enum(['gemini', 'nemotron'])).default(['gemini', 'nemotron']),
  cases: z
    .array(z.object({ dish: z.string(), allergies: z.array(z.string()).default([]), diet: z.string().optional(), goals: z.array(z.string()).default([]) }))
    .default([
      { dish: 'Palak paneer', allergies: ['Dairy', 'Tree Nut'], goals: ['High Protein'] },
      { dish: 'Chicken biryani', allergies: [], goals: ['Low Calorie'] },
      { dish: 'Pad thai', allergies: ['Peanut', 'Shellfish'], goals: [] },
      { dish: 'Margherita pizza', allergies: ['Gluten'], goals: ['Low Calorie'] },
      { dish: 'Masala dosa', allergies: [], diet: 'Jain', goals: [] },
    ]),
});

/**
 * POST /api/dev/benchmark (development only): runs the same dishes through each
 * provider and reports latency, schema pass rate, allergen conflicts and how
 * well the model's calories match the calculated ones. Nothing is saved.
 */
export const POST = route('generate', async ({ req }) => {
  if (process.env.NODE_ENV === 'production' && process.env.BENCHMARK_ENABLED !== 'true') throw notFound();
  const body = await readJson(req, Body);
  const rows = [];
  for (const name of body.providers) {
    let provider;
    try {
      provider = createProvider(name);
    } catch (err) {
      rows.push({ provider: name, error: (err as Error).message });
      continue;
    }
    for (const c of body.cases) {
      const merged = mergeConstraints(
        { dish: c.dish, allergies: c.allergies, goals: c.goals, dietaryPreferences: c.diet },
        { user_id: 'bench', display_name: null, allergies: [], allergy_severity: 'moderate', diet: null, goals: [], dislikes: [], household_size: 2, updated_at: '' },
      );
      const health = deriveHealthTargets({ dish: merged.dish, goals: merged.goals });
      const started = Date.now();
      try {
        const out = await provider.generateRecipe({ system: RECIPE_SYSTEM, prompt: buildRecipePrompt(merged, health), jsonSchema: RECIPE_JSON_SCHEMA });
        const parsed = AiRecipeSchema.safeParse(out.data);
        if (!parsed.success) {
          rows.push({ provider: name, model: out.model, dish: c.dish, latencyMs: Date.now() - started, schemaOk: false, problem: describeIssues(parsed.error) });
          continue;
        }
        const v = await verifyRecipe(parsed.data, merged, health);
        const calc = v.nutrition.perServing?.calories ?? null;
        const claimed = v.nutrition.modelEstimate?.calories ?? null;
        rows.push({
          provider: name,
          model: out.model,
          dish: c.dish,
          latencyMs: Date.now() - started,
          schemaOk: true,
          allergenConflicts: v.hardProblems.length,
          conflicts: v.hardProblems,
          softIssues: v.softProblems.length,
          nutritionMethod: v.nutrition.method,
          coverage: v.nutrition.coverage,
          calculatedKcal: calc,
          modelKcal: claimed,
          kcalGapPct: calc && claimed ? Math.round(((claimed - calc) / calc) * 100) : null,
          ingredients: v.view.ingredients.length,
        });
      } catch (err) {
        rows.push({ provider: name, dish: c.dish, latencyMs: Date.now() - started, error: (err as Error).message });
      }
    }
  }
  return NextResponse.json({ success: true, data: rows });
});
