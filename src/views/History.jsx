'use client';

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from '@/lib/navigation';
import { RefreshCw, UtensilsCrossed } from 'lucide-react';
import { getHistory } from '@/services/userFeaturesApi';
import RecipeCard from '../components/RecipeCard/RecipeCard';
import RecipeCardSkeleton from '../components/RecipeCard/RecipeCardSkeleton';
import { getRecipeImage } from '../utils/recipeFallbackImage';
import { useSavedRecipes } from '../context/SavedRecipesContext';
import { timeAgo } from '../utils/timeAgo';

export default function History() {
  // Loaded after mount, so the server-rendered HTML and the first client render match.
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { savedIds, toggleSave } = useSavedRecipes();

  const load = useCallback(() => {
    getHistory().then((res) => {
      if (res.success && Array.isArray(res.data)) {
        setRecipes(res.data);
        setError('');
      } else {
        setError(res.error || 'Could not load your history.');
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mx-auto max-w-7xl p-5 sm:p-8">
      <h1 className="text-3xl font-bold mb-6 text-olive-dark">Your Recipe History</h1>
      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
          <span>
            {error}
            {recipes.length > 0 && ' Showing the last list we loaded.'}
          </span>
          <button
            type="button"
            onClick={() => {
              setError('');
              load();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold text-rose-600 border border-rose-200 hover:bg-rose-100"
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      )}
      {loading ? (
        <div className="grid justify-items-center gap-6 [grid-template-columns:repeat(auto-fill,minmax(258px,1fr))] sm:justify-items-start">
          {Array.from({ length: 8 }).map((_, i) => (
            <RecipeCardSkeleton key={i} />
          ))}
        </div>
      ) : recipes.length === 0 ? (
        !error && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-cream-300 bg-cream-100 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-olive-soft text-olive-dark">
              <UtensilsCrossed size={20} />
            </span>
            <p className="text-sm text-ink-soft">No recipes found in history yet.</p>
          </div>
        )
      ) : (
        <div className="grid justify-items-center gap-6 [grid-template-columns:repeat(auto-fill,minmax(258px,1fr))] sm:justify-items-start">
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              image={getRecipeImage(recipe)}
              title={recipe.dish_name}
              subtitle={recipe.cuisine || recipe.category}
              description={recipe.description}
              timeAgo={timeAgo(recipe.created_at)}
              onOpen={() => navigate(`/recipe/${recipe.id}`)}
              saved={savedIds.has(recipe.id)}
              onSave={() => toggleSave(recipe.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
