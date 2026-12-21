import { route, readJson } from '@/lib/http';
import { ChatRequestSchema } from '@/modules/recipes/recipe.schema';
import { answerNutritionQuestion } from '@/modules/nutrition/chat.service';

export const maxDuration = 60;

export const POST = route('chat', async ({ req, user, store }) => {
  const body = await readJson(req, ChatRequestSchema);
  return answerNutritionQuestion(store, user.id, body.messages);
});
