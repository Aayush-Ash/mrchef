'use client';

import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from '@/lib/navigation';
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, Info, Loader2, Sparkles } from "lucide-react";
import StepProgress from "../components/CreateRecipeWizard/StepProgress";
import OptionCard from "../components/CreateRecipeWizard/OptionCard";
import GeneratingOverlay from "../components/CreateRecipeWizard/GeneratingOverlay";
import IngredientsStep from "../components/CreateRecipeWizard/IngredientsStep";
import { getWizardSteps, MoreOptionsIcon } from "../components/CreateRecipeWizard/wizardData";
import { apiFetch } from '@/lib/api-client';
import { getProfile } from '@/services/userFeaturesApi';

export default function CreateRecipe() {
  const location = useLocation();
  const navigate = useNavigate();
  const mode = location.state?.mode || "dish";
  const initialDish = mode === "dish" || mode === "scan" ? location.state?.dish?.trim() || "" : "";
  const isQuickMeal = mode === "leftovers";

  const steps = useMemo(() => getWizardSteps(mode), [mode]);
  const TOTAL_STEPS = steps.length;

  const [step, setStep] = useState(initialDish && mode === "dish" ? 2 : 1);
  const [dish, setDish] = useState(initialDish);
  const [ingredients, setIngredients] = useState(() =>
    Array.isArray(location.state?.ingredients) ? location.state.ingredients.filter(Boolean) : []
  );
  const [selections, setSelections] = useState(() => {
    const initial = {};
    const dietPreference = location.state?.dietPreference;
    if (dietPreference) initial.cookingStyle = dietPreference === "veg" ? "Vegetarian" : "Non-Vegetarian";
    // Diet chips on the home page ("Low Calorie", "Keto Friendly"...) preselect the goal.
    if (Array.isArray(location.state?.presetGoals)) initial.goals = location.state.presetGoals.slice(0, 3);
    return initial;
  });
  const [customAllergyText, setCustomAllergyText] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [savedAllergies, setSavedAllergies] = useState([]);

  // Allergies saved on the profile are always applied on the server; show them here.
  useEffect(() => {
    getProfile().then((res) => {
      if (res.success && Array.isArray(res.data?.allergies)) setSavedAllergies(res.data.allergies);
    });
  }, []);

  const stepConfig = steps[step - 1];

  const isSelected = (value) => {
    const current = selections[stepConfig.key];
    if (stepConfig.selectionMode === "multi") {
      return (current || []).includes(value);
    }
    return current === value;
  };

  const handleSelect = (value) => {
    const { key, selectionMode, max } = stepConfig;

    setSelections((prev) => {
      if (selectionMode === "multi") {
        const arr = prev[key] || [];

        if (key === "allergies") {
          if (value === "None") {
            return { ...prev, allergies: arr.includes("None") ? [] : ["None"] };
          }
          const withoutNone = arr.filter((v) => v !== "None");
          return {
            ...prev,
            allergies: withoutNone.includes(value)
              ? withoutNone.filter((v) => v !== value)
              : [...withoutNone, value],
          };
        }

        if (arr.includes(value)) return { ...prev, [key]: arr.filter((v) => v !== value) };
        if (max && arr.length >= max) return prev;
        return { ...prev, [key]: [...arr, value] };
      }

      return { ...prev, [key]: prev[key] === value ? "" : value };
    });
  };

  const visibleOptions = useMemo(() => {
    if (stepConfig.type !== "options") return [];
    return showMore && stepConfig.moreOptions
      ? [...stepConfig.options, ...stepConfig.moreOptions]
      : stepConfig.options;
  }, [stepConfig, showMore]);

  const goToStep = (next) => {
    setShowMore(false);
    setShowInfo(false);
    setError("");
    setStep(next);
  };

  const customAllergies = customAllergyText
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

  const handleBack = () => {
    if (step === 1) {
      navigate("/");
      return;
    }
    goToStep(step - 1);
  };

  const buildSeedDish = () => {
    if (mode === "dish") return dish.trim();
    if (mode === "scan") return dish.trim() || "A healthy recipe with superfoods";
    if (mode === "leftovers") {
      return ingredients.length
        ? `A 10-minute meal using ${ingredients.slice(0, 5).join(", ")}`
        : "A 10-minute healthy meal";
    }
    if (mode === "ingredients") {
      return ingredients.length
        ? `A recipe using ${ingredients.slice(0, 4).join(", ")}`
        : "A healthy home-style recipe";
    }
    const chosen = selections.superfoods || [];
    return chosen.length
      ? `A recipe featuring ${chosen.slice(0, 3).join(", ")}`
      : "A healthy recipe with superfoods";
  };

  const handleGenerate = async () => {
    if (submitting) return;
    const seedDish = buildSeedDish();
    if (!seedDish.trim()) return;

    setSubmitting(true);
    setError("");

    try {
      const goals = selections.goals?.length ? selections.goals : ["Healthy eating"];
      const allergies = [
        ...(selections.allergies || []).filter((a) => a !== "None"),
        ...customAllergies,
      ];
      const dietaryPreferences = selections.cookingStyle || "No Preference";
      const spiceLevel = selections.spiceLevel || undefined;
      const cuisine = selections.cuisine || undefined;
      const mealType = selections.mealType || undefined;
      const usesIngredients = mode === "ingredients" || mode === "leftovers";
      const usesSuperfoods = mode === "superfoods" || mode === "scan";

      const data = await apiFetch("/api/recipes/generate", {
        method: "POST",
        timeoutMs: 180000,
        body: {
          dish: seedDish,
          goals,
          allergies,
          dietaryPreferences,
          spiceLevel,
          cuisine,
          mealType,
          ingredients: usesIngredients ? ingredients : undefined,
          superfoods: usesSuperfoods ? selections.superfoods || [] : undefined,
          equipment: selections.equipment?.length ? selections.equipment : undefined,
          maxTotalMinutes: isQuickMeal ? 10 : undefined,
          leftoverMode: isQuickMeal || undefined,
        },
      });
      if (data.success && data.data?.id) {
        const recipe = data.data;
        const recipeId = String(recipe.id);
        navigate(`/recipe/${recipeId}`, {
          state: {
            recipeId,
            preferences: {
              dish: seedDish,
              goals,
              allergies,
              dietaryPreference: dietaryPreferences,
              spiceLevel: spiceLevel || null,
            },
            // The full recipe, so the page renders instantly without a second request.
            recipe,
          },
        });
      } else {
        const conflicts = Array.isArray(data.details?.conflicts) ? data.details.conflicts.slice(0, 2).join(" ") : "";
        setError([data.error || "Something went wrong. Please try again.", conflicts].filter(Boolean).join(" "));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinue = () => {
    if (step < TOTAL_STEPS) {
      goToStep(step + 1);
      return;
    }
    handleGenerate();
  };

  const handleSkip = () => {
    if (step < TOTAL_STEPS) {
      goToStep(step + 1);
    } else {
      handleGenerate();
    }
  };

  const isLastStep = step === TOTAL_STEPS;
  const continueDisabled =
    (stepConfig.type === "dish" && !dish.trim()) ||
    (isQuickMeal && stepConfig.type === "ingredients" && ingredients.length === 0) ||
    submitting;

  const nextStepLabel = !isLastStep ? steps[step]?.label : null;

  return (
    <div className="min-h-screen w-full bg-cream">
      <GeneratingOverlay show={submitting} />
      <div className="mx-auto w-full max-w-6xl px-6 py-8 sm:px-10">
        {/* Back */}
        <button
          type="button"
          onClick={handleBack}
          className="flex items-center gap-2 rounded-full bg-cream-100 px-4 py-2 text-sm font-medium text-ink-soft transition hover:bg-cream-200"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        {mode === "scan" && dish && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-olive-soft px-4 py-2 text-sm font-semibold text-olive-deep">
            <Sparkles size={14} /> Cooking your scanned meal: {dish}
          </p>
        )}
        {isQuickMeal && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber/20 px-4 py-2 text-sm font-semibold text-ink">
            ⏱ 10-minute meal from what's left
          </p>
        )}

        {/* Step indicator */}
        <div className="mt-8">
          <StepProgress steps={steps} currentStep={step} />
        </div>

        <div className="mt-2 flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${mode}-${step}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mt-10"
          >
            {stepConfig.type === "dish" ? (
              <DishStep
                dish={dish}
                setDish={setDish}
                onSubmit={handleContinue}
                totalSteps={TOTAL_STEPS}
              />
            ) : (
              <>
                <div className="flex items-start justify-between gap-6">
                  <div>
                    <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">
                      Step {step} of {TOTAL_STEPS}
                    </p>
                    <h1 className="mt-3 max-w-2xl font-serif text-[28px] font-bold leading-tight text-ink sm:text-[38px]">
                      {stepConfig.title}
                    </h1>
                    <p className="mt-3 max-w-xl text-[16px] text-ink-soft">
                      {stepConfig.subtitle}
                    </p>
                  </div>
                </div>

                {stepConfig.type === "options" && (
                  <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleOptions.map((option) => (
                      <OptionCard
                        key={option.value}
                        option={option}
                        selected={isSelected(option.value)}
                        onSelect={handleSelect}
                      />
                    ))}
                  </div>
                )}

                {stepConfig.type === "ingredients" && (
                  <IngredientsStep ingredients={ingredients} setIngredients={setIngredients} />
                )}

                {stepConfig.allowCustomInput && (
                  <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-cream-300 bg-cream-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[14px] font-semibold text-ink">
                        {stepConfig.customInputLabel}
                      </p>
                      <p className="text-[12px] text-ink-muted">
                        {stepConfig.customInputHint}
                      </p>
                    </div>
                    <input
                      value={customAllergyText}
                      onChange={(e) => setCustomAllergyText(e.target.value)}
                      placeholder={stepConfig.customInputPlaceholder}
                      className="h-11 w-full rounded-full border border-cream-300 bg-white px-4 text-sm outline-none focus:border-olive sm:w-72"
                    />
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="mt-4 text-sm font-medium text-red-500">{error}</p>
            )}
          </motion.div>
        </AnimatePresence>

          </div>
          <RecipeSummary dish={dish} ingredients={ingredients} selections={selections} savedAllergies={savedAllergies} isQuickMeal={isQuickMeal} onEditDish={() => setStep(1)} />
        </div>

        {/* Footer */}
        <div className="mt-12 flex flex-wrap items-start justify-between gap-4 border-t border-cream-300 pt-6">
          {stepConfig.footerLeft === "more" && stepConfig.moreOptions && !showMore ? (
            <button
              type="button"
              onClick={() => setShowMore(true)}
              className="flex items-center gap-2 rounded-full border border-cream-300 bg-white px-4 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-cream-100"
            >
              <MoreOptionsIcon size={16} />
              {stepConfig.moreLabel}
              <ChevronDown size={14} />
            </button>
          ) : stepConfig.footerLeft === "info" ? (
            <div className="max-w-sm">
              <button
                type="button"
                onClick={() => setShowInfo((v) => !v)}
                className="flex items-center gap-2 text-sm font-medium text-ink-soft transition hover:text-ink"
              >
                <Info size={16} />
                {stepConfig.infoLabel}
                <ChevronDown
                  size={14}
                  className={showInfo ? "rotate-180 transition-transform" : "transition-transform"}
                />
              </button>
              {showInfo && (
                <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">
                  {stepConfig.infoText}
                </p>
              )}
            </div>
          ) : (
            <span />
          )}

          <div className="ml-auto flex items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={handleSkip}
                disabled={submitting}
                className="flex flex-col items-center rounded-full bg-cream-100 px-6 py-2.5 leading-tight text-ink-soft transition hover:bg-cream-200 disabled:opacity-60"
              >
                <span className="text-[14px] font-semibold">Skip for now</span>
                <span className="text-[11px] text-ink-muted">I'll choose later</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleContinue}
              disabled={continueDisabled}
              className="flex flex-col items-center rounded-full bg-olive-dark px-7 py-2.5 leading-tight text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex items-center gap-2 text-[14px] font-semibold">
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : isLastStep ? (
                  <Sparkles size={16} />
                ) : null}
                {isLastStep ? "Generate Recipe" : "Continue"}
                {!isLastStep && <ArrowRight size={16} />}
              </span>
              <span className="text-[11px] text-white/75">
                {isLastStep ? "Let's cook!" : `Next: ${nextStepLabel}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecipeSummary({ dish, ingredients, selections, savedAllergies, isQuickMeal, onEditDish }) {
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && x !== "None").join(", ") : v || "");
  const rows = [
    isQuickMeal
      ? { label: "Ingredients left", value: ingredients.join(", ") }
      : { label: "Dish", value: dish, edit: true },
    { label: "Health goals", value: list(selections.goals) },
    { label: "Allergies", value: list(selections.allergies) },
    ...(savedAllergies.length ? [{ label: "Saved allergies (always applied)", value: savedAllergies.join(", "), profile: true }] : []),
    { label: "Cooking style", value: list(selections.cookingStyle) },
  ];
  return (
    <aside className="w-full shrink-0 space-y-4 rounded-xl border border-cream-300 bg-cream-100 p-5 lg:sticky lg:top-6 lg:w-72">
      <p className="text-[15px] font-semibold text-ink">Your recipe so far</p>
      {rows.map((row) => (
        <div key={row.label} className="border-b border-cream-300 pb-3 last:border-b-0 last:pb-0">
          <p className="type-eyebrow-muted">{row.label}</p>
          <p className="mt-1 flex items-center justify-between gap-2 text-[14px] text-ink">
            <span className={row.value ? "" : "text-ink-muted"}>{row.value || "Not set yet"}</span>
            {row.edit && row.value && (
              <button type="button" onClick={onEditDish} className="text-[12px] underline">
                Edit
              </button>
            )}
            {row.profile && (
              <Link to="/profile" className="text-[12px] underline">
                Change
              </Link>
            )}
          </p>
        </div>
      ))}
      <p className="flex gap-2 text-[12px] leading-relaxed text-ink-soft">
        <Info size={14} className="mt-0.5 shrink-0" />
        You can pick more than one goal. We balance them in one recipe.
      </p>
    </aside>
  );
}

function DishStep({ dish, setDish, onSubmit, totalSteps }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">
        Step 1 of {totalSteps}
      </p>
      <h1 className="mt-3 max-w-2xl font-serif text-[28px] font-bold leading-tight text-ink sm:text-[38px]">
        What are we making healthier today?
      </h1>
      <p className="mt-3 max-w-xl text-[16px] text-ink-soft">
        Type the dish you'd like a personalized, healthier recipe for.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="mt-8 flex h-[64px] items-center gap-3 rounded-full border border-cream-300 bg-cream-100 px-6 shadow-sm focus-within:border-olive focus-within:ring-2 focus-within:ring-olive-soft"
      >
        <input
          autoFocus
          value={dish}
          onChange={(e) => setDish(e.target.value)}
          placeholder="e.g. Butter Chicken, Chocolate Cake..."
          className="flex-1 bg-transparent outline-none ring-0 text-ink"
        />
      </form>
    </div>
  );
}
