import { NextResponse } from 'next/server';
import { route, readJson } from '@/lib/http';
import { SwapRequestSchema } from '@/modules/recipes/recipe.schema';
import { swapIngredient } from '@/modules/recipes/recipe.service';

export const maxDuration = 120;

export const POST = route<{ id: string }>('generate', async ({ req, params, user, store }) => {
  const body = await readJson(req, SwapRequestSchema);
  const { recipe, swap } = await swapIngredient(store, params.id, user.id, body.ingredient, body.substitute);
  return NextResponse.json({ success: true, data: recipe, swap });
});
