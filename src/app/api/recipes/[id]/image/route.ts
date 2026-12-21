import { route } from '@/lib/http';
import { generateRecipeImage } from '@/modules/recipes/recipe.service';

export const maxDuration = 120;

/** POST: make the dish photo. Returns { image_url: null } when image generation is off. */
export const POST = route<{ id: string }>('generate', async ({ params, user, store }) => ({
  image_url: await generateRecipeImage(store, params.id, user.id),
}));
