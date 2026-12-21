import { route, readJson } from '@/lib/http';
import { RecipeOrchestrator } from '@/modules/ai/orchestrator';
import { RecipeRequestSchema } from '@/modules/recipes/recipe.schema';

export const maxDuration = 180;

/** POST /api/recipes/generate: the full generate-and-verify pipeline. */
export const POST = route('generate', async ({ req, user, store }) => {
  const body = await readJson(req, RecipeRequestSchema);
  return new RecipeOrchestrator(store, user.id).generate(body);
});
