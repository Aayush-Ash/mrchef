/**
 * RecipeOrchestrator: the 12-step pipeline from the architecture brief.
 *  1-3  request in, profile loaded, hard constraints merged (route + profile service)
 *  4    prompt built, structured output requested
 *  5    response validated against the schema
 *  6-10 normalise, resolve, allergen check, nutrition, business rules (recipe.verify)
 *  11   valid -> persist and return
 *  12   invalid -> regenerate with the reasons, a bounded number of times, then reject
 */
import 'server-only';
import { env } from '@/lib/env';
import { newId, nowIso, type Store } from '@/lib/db';
import { unprocessable } from '@/lib/errors';
import { deriveHealthTargets } from '@/modules/nutrition/health-targets';
import { saveRecipe } from '@/modules/recipes/recipe.repository';
import { AiRecipeSchema, describeIssues, RECIPE_JSON_SCHEMA } from '@/modules/recipes/recipe.schema';
import { verifyRecipe, type Verified } from '@/modules/recipes/recipe.verify';
import { getProfile, mergeConstraints } from '@/modules/users/profile.service';
import type { RecipeRequest, RecipeView } from '@/types/recipe';
import { buildRecipePrompt, RECIPE_SYSTEM } from './prompts';
import { runWithFallback } from './router';
import { recordUsage } from './usage';

export class RecipeOrchestrator {
  constructor(
    private readonly store: Store,
    private readonly userId: string,
    private readonly maxAttempts = env.recipeMaxAttempts,
  ) {}

  async generate(request: RecipeRequest): Promise<RecipeView> {
    const profile = await getProfile(this.store, this.userId);
    const merged = mergeConstraints(request, profile);
    const health = deriveHealthTargets({ dish: merged.dish, goals: merged.goals });

    let feedback = '';
    let best: { v: Verified; provider: string; model: string; attempt: number } | null = null;
    let lastHard: string[] = [];

    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      const prompt = buildRecipePrompt(merged, health, feedback);
      const started = Date.now();
      let routed;
      try {
        routed = await runWithFallback((p) => p.generateRecipe({ system: RECIPE_SYSTEM, prompt, jsonSchema: RECIPE_JSON_SCHEMA }));
      } catch (err) {
        await recordUsage(this.store, this.userId, {
          task: 'recipe', provider: 'unknown', model: '', attempt, ok: false, outcome: `provider error: ${(err as Error).message}`, latency_ms: Date.now() - started,
        });
        // Provider outages are not retried here: the router already tried the configured fallback.
        if (best) break;
        throw err;
      }
      const out = routed.result;
      const usage = {
        task: 'recipe' as const, provider: out.provider, model: out.model, attempt, latency_ms: out.latencyMs,
        used_fallback: routed.usedFallback, input_tokens: out.inputTokens, output_tokens: out.outputTokens,
      };

      const parsed = AiRecipeSchema.safeParse(out.data);
      if (!parsed.success) {
        feedback = `Your JSON did not match the schema: ${describeIssues(parsed.error)}.`;
        await recordUsage(this.store, this.userId, { ...usage, ok: false, outcome: `schema: ${describeIssues(parsed.error)}` });
        continue;
      }

      const v = await verifyRecipe(parsed.data, merged, health);
      if (v.hardProblems.length) {
        lastHard = v.hardProblems;
        feedback = `ALLERGY/DIET CONFLICTS (must fix): ${v.hardProblems.join(' ')} ${v.softProblems.join(' ')}`.trim();
        await recordUsage(this.store, this.userId, { ...usage, ok: false, outcome: `conflict: ${v.hardProblems.join(' ')}` });
        continue;
      }
      if (!best || v.softProblems.length < best.v.softProblems.length) best = { v, provider: out.provider, model: out.model, attempt };
      await recordUsage(this.store, this.userId, { ...usage, ok: true, outcome: v.softProblems.length ? `accepted with ${v.softProblems.length} soft issues` : 'passed' });
      // Return immediately once schema + allergy/diet checks pass and nutrition is available with minor/no soft notes.
      if (v.nutrition.method !== 'unavailable' && v.softProblems.length <= 2) break;
      feedback = v.softProblems.join(' ');
    }

    if (!best) {
      throw unprocessable(
        lastHard.length
          ? "We couldn't make a version of this dish that passes your allergy and diet checks. Try another dish or fewer restrictions."
          : "The recipe came back incomplete twice. Please try again.",
        { conflicts: lastHard },
      );
    }

    const now = nowIso();
    const view: RecipeView = {
      ...best.v.view,
      details: { ...best.v.view.details, unmetTargets: best.v.softProblems.filter((p) => !/^(Write the recipe for exactly|You listed an allergen)/.test(p)) },
      id: newId(),
      user_id: this.userId,
      created_at: now,
      updated_at: now,
      generation: { provider: best.provider, model: best.model, attempts: best.attempt },
    };
    return saveRecipe(this.store, view);
  }
}
