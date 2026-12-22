'use client';

import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from '@/lib/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  UploadCloud,
  Sun,
  ScanEye,
  Focus,
  ShieldCheck,
  CircleCheck,
  Loader2,
  Flame,
  Dumbbell,
  Wheat,
  Droplet,
  Candy,
  Pencil,
  Trash2,
  Plus,
  RefreshCw,
  Sparkles,
  Timer,
  NotebookPen,
  Info,
} from 'lucide-react';
import { apiFetch } from '@/lib/api-client';
import { addNutritionLog, getNutritionLog, grams } from '@/services/userFeaturesApi';

const ANALYSIS_STEPS = [
  'Detecting ingredients',
  'Estimating calories',
  'Analyzing nutrition',
  'Finding healthier swaps',
];

const TIPS = [
  { icon: Sun, title: 'Good lighting', text: 'Use natural light or bright indoor light.' },
  { icon: ScanEye, title: 'Top view', text: 'Shoot from above so we can see all ingredients.' },
  { icon: Focus, title: 'Focus on the meal', text: 'Make sure the dish is in focus and not blurry.' },
  { icon: ShieldCheck, title: 'Minimal background', text: 'Avoid clutter so we can focus on your meal.' },
];

const MAX_IMAGE_DIM = 1280;

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve({
        base64: result.slice(result.indexOf(',') + 1),
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Resize/compress large photos client-side so uploads stay well under Vercel's 4.5 MB limit. */
async function prepareScanImage(file) {
  if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
    return fileToBase64(file);
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = objectUrl;
    });
    const maxSide = Math.max(img.naturalWidth || 0, img.naturalHeight || 0);
    if (!maxSide || (maxSide <= MAX_IMAGE_DIM && file.size <= 1_500_000)) {
      return fileToBase64(file);
    }
    const scale = Math.min(1, MAX_IMAGE_DIM / maxSide);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return fileToBase64(file);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    return {
      base64: dataUrl.slice(dataUrl.indexOf(',') + 1),
      mimeType: 'image/jpeg',
    };
  } catch {
    return fileToBase64(file);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}


export default function ScanMeal() {
  const navigate = useNavigate();
  const location = useLocation();

  const [stage, setStage] = useState('upload'); // upload | analyzing | results | error
  const [imagePreview, setImagePreview] = useState(null);
  const [activeStep, setActiveStep] = useState(0);
  const [result, setResult] = useState(null);
  const [ingredients, setIngredients] = useState([]);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (stage !== 'analyzing') return undefined;
    const interval = setInterval(() => {
      setActiveStep((s) => (s < ANALYSIS_STEPS.length - 1 ? s + 1 : s));
    }, 900);
    return () => clearInterval(interval);
  }, [stage]);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;

    setImagePreview(URL.createObjectURL(file));
    setActiveStep(0);
    setStage('analyzing');
    setError('');

    try {
      const { base64, mimeType } = await prepareScanImage(file);
      const data = await apiFetch('/api/scan', {
        method: 'POST',
        timeoutMs: 60000,
        body: { image: base64, mimeType },
      });

      if (data.success && data.data) {
        setResult(data.data);
        setIngredients(data.data.ingredients || []);
        setStage('results');
      } else if (data.needsName || /dish name/i.test(data.error || '')) {
        // Without photo recognition, ask what the dish is and estimate from that.
        setError(data.error || '');
        setStage('name');
      } else {
        setError(data.error || 'Failed to analyze the photo.');
        setStage('error');
      }
    } catch {
      setError('Could not read that image. Please try another photo.');
      setStage('error');
    }
  };

  useEffect(() => {
    const incomingFile = location.state?.file;
    if (!incomingFile) return;

    navigate(location.pathname, { replace: true, state: null });
    const timer = setTimeout(() => handleFile(incomingFile), 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleReset = () => {
    setStage('upload');
    setImagePreview(null);
    setResult(null);
    setIngredients([]);
    setEditing(false);
    setError('');
    setLogged(false);
    setDishName('');
  };

  const [logged, setLogged] = useState(false);
  const [todayKcal, setTodayKcal] = useState(0);
  const refreshToday = () =>
    getNutritionLog().then((res) => {
      if (!res.success || !Array.isArray(res.data)) return;
      const today = new Date().toDateString();
      setTodayKcal(
        res.data
          .filter((e) => new Date(e.logged_at).toDateString() === today)
          .reduce((sum, e) => sum + (Number(e.calories) || 0), 0),
      );
    });
  useEffect(() => {
    refreshToday();
  }, []);
  const [dishName, setDishName] = useState('');

  const handleNameSubmit = async (e) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    setActiveStep(0);
    setStage('analyzing');
    const data = await apiFetch('/api/scan', { method: 'POST', body: { dishName: dishName.trim() } });
    if (data.success && data.data) {
      setResult(data.data);
      setIngredients(data.data.ingredients || []);
      setStage('results');
    } else {
      setError(data.error || 'Could not estimate that dish.');
      setStage('error');
    }
  };

  const handleConfirm = () => {
    navigate('/create', { state: { dish: result.dish_name } });
  };

  const handleSuperfoods = () => {
    navigate('/create', { state: { mode: 'scan', dish: result.dish_name } });
  };

  const handleLeftovers = () => {
    navigate('/create', {
      state: { mode: 'leftovers', ingredients: ingredients.map((i) => i.name).filter(Boolean) },
    });
  };

  const handleLog = async () => {
    const res = await addNutritionLog({
      dish_name: result.dish_name,
      calories: Number(result.calories) || 0,
      protein: grams(result.protein),
      fats: grams(result.fats),
      fiber: grams(result.fiber),
      sugar: grams(result.sugar),
      method: result.nutrition_meta?.method || 'estimated',
      source: 'scan',
    });
    if (res.success) {
      setLogged(true);
      refreshToday();
    } else {
      setError(res.error || 'Could not save to your log.');
    }
  };

  const updateIngredient = (index, field, value) => {
    setIngredients((prev) => prev.map((ing, i) => (i === index ? { ...ing, [field]: value } : ing)));
  };

  const removeIngredient = (index) => {
    setIngredients((prev) => prev.filter((_, i) => i !== index));
  };

  const addIngredient = () => {
    setIngredients((prev) => [...prev, { name: '', qty: '' }]);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 sm:p-10">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-ink-soft hover:text-ink mb-6 transition-colors font-medium"
      >
        <ArrowLeft size={20} />
        Back
      </button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold leading-tight text-ink">Scan your meal</h1>
          <p className="mt-2 text-ink-soft">Upload a photo to see what&apos;s in it and get a healthier version.</p>
        </div>
        <div className="rounded-xl border border-cream-300 px-4 py-2.5">
          <p className="text-[12px] text-ink-muted">Today&apos;s intake</p>
          <p className="font-bold text-ink">{todayKcal.toLocaleString()} kcal</p>
        </div>
      </div>

      {stage === 'upload' && (
        <div className="mt-6 rounded-xl border border-cream-300 bg-cream-100 p-4">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            <Info size={15} /> Tips for a good scan
          </p>
          <ul className="mt-2 grid gap-1.5 text-[13px] text-ink-soft sm:grid-cols-3">
            <li>Use good light and shoot from above</li>
            <li>Keep the whole plate in the frame</li>
            <li>One dish per photo works best</li>
          </ul>
        </div>
      )}

      <AnimatePresence mode="wait">
        {stage === 'upload' && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="mt-8"
          >
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed p-10 text-center transition-colors ${
                dragActive ? 'border-olive bg-olive-soft/40' : 'border-cream-300 bg-cream-100'
              }`}
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber/20 text-amber">
                <UploadCloud size={28} />
              </span>
              <div>
                <p className="font-semibold text-ink">Drag &amp; drop an image here</p>
                <p className="text-sm text-ink-muted">or click to upload</p>
              </div>

              <div className="flex w-full max-w-xs flex-col gap-3 mt-2">
                <label
                  htmlFor="scan-choose-image"
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-full bg-olive-dark px-6 py-3 font-semibold text-white transition hover:bg-olive-deep"
                >
                  <UploadCloud size={18} />
                  Choose Image
                </label>
                <label
                  htmlFor="scan-use-camera"
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-cream-300 bg-white px-6 py-3 font-semibold text-ink transition hover:bg-cream-100"
                >
                  <Camera size={18} />
                  Use Camera
                </label>
              </div>

              <input
                id="scan-choose-image"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <input
                id="scan-use-camera"
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>

            <p className="mt-8 mb-4 text-sm font-semibold text-ink">
              Tips for best results
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TIPS.map((tip) => (
                <div
                  key={tip.title}
                  className="flex items-start gap-3 rounded-2xl border border-cream-300 bg-white p-4"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive-soft text-olive-dark">
                    <tip.icon size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{tip.title}</p>
                    <p className="text-xs text-ink-muted">{tip.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {stage === 'analyzing' && (
          <motion.div
            key="analyzing"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="mt-8 rounded-3xl border border-cream-300 bg-white p-8"
          >
            <div className="flex flex-col items-center text-center">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Uploaded meal"
                  className="h-40 w-40 rounded-2xl object-cover border border-cream-300 shadow-sm"
                />
              )}
              <p className="mt-5 font-serif text-xl font-bold text-ink">
                Analyzing your meal...
              </p>
              <p className="text-sm text-ink-muted">This usually takes just a few seconds.</p>
            </div>

            <div className="mt-6 space-y-3 max-w-sm mx-auto">
              {ANALYSIS_STEPS.map((step, i) => (
                <div key={step} className="flex items-center gap-3">
                  {i < activeStep ? (
                    <CircleCheck size={18} className="text-olive shrink-0" />
                  ) : i === activeStep ? (
                    <Loader2 size={18} className="animate-spin text-amber shrink-0" />
                  ) : (
                    <span className="h-[18px] w-[18px] rounded-full border-2 border-cream-300 shrink-0" />
                  )}
                  <span className={`text-sm ${i <= activeStep ? 'text-ink font-medium' : 'text-ink-muted'}`}>
                    {step}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {stage === 'name' && (
          <motion.form
            key="name"
            onSubmit={handleNameSubmit}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="mt-8 rounded-3xl border border-cream-300 bg-white p-8 text-center"
          >
            {imagePreview && (
              <img src={imagePreview} alt="Uploaded meal" className="mx-auto h-40 w-40 rounded-2xl object-cover border border-cream-300 shadow-sm" />
            )}
            <p className="mt-5 font-serif text-xl font-bold text-ink">What is this dish?</p>
            <p className="text-sm text-ink-muted">{error || 'Type its name and we will estimate the calories.'}</p>
            <div className="mx-auto mt-4 flex max-w-md gap-2">
              <input
                autoFocus
                aria-label="Dish name"
                maxLength={120}
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="e.g. Chicken biryani"
                className="h-11 flex-1 rounded-full border border-cream-300 px-4 text-sm outline-none focus:border-olive"
              />
              <button type="submit" className="rounded-full bg-olive-dark px-5 text-sm font-semibold text-white hover:bg-olive-deep">
                Estimate
              </button>
            </div>
          </motion.form>
        )}

        {stage === 'error' && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="mt-8 rounded-3xl border border-cream-300 bg-white p-8 text-center"
          >
            <p className="font-semibold text-red-500">{error}</p>
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-olive-dark px-6 py-2.5 font-semibold text-white transition hover:bg-olive-deep"
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </motion.div>
        )}

        {stage === 'results' && result && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="mt-8 rounded-3xl border border-cream-300 bg-white p-6 sm:p-8"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-olive-dark mb-3">
              <Sparkles size={16} />
              We found your meal!
            </p>

            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt={result.dish_name}
                  className="w-full sm:w-40 h-40 rounded-2xl object-cover border border-cream-300 shadow-sm shrink-0"
                />
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-serif text-2xl font-bold text-ink">{result.dish_name}</h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-olive-soft px-2.5 py-1 text-xs font-semibold text-olive-deep">
                    <CircleCheck size={12} />
                    {result.estimated ? 'Estimate' : `${Math.round(result.confidence)}% match`}
                  </span>
                </div>
                <p className="text-sm text-ink-muted mt-1">
                  {[result.category, result.cuisine].filter(Boolean).join(' · ')}
                </p>
                <p className="text-xs text-ink-muted mt-1">
                  {result.nutrition_meta?.method === 'calculated'
                    ? 'Nutrition calculated from the ingredient amounts below.'
                    : result.nutrition_meta?.method === 'estimated'
                      ? 'Nutrition estimated: some ingredients could not be measured or matched.'
                      : 'Nutrition not available for this meal.'}
                </p>
                {result.safety?.conflicts?.length > 0 && (
                  <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    Heads up: {result.safety.conflicts.slice(0, 2).join(' ')}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4">
                  <MacroTile icon={Flame} label="Calories" value={result.calories} iconColor="text-amber" />
                  <MacroTile icon={Dumbbell} label="Protein" value={result.protein} iconColor="text-blue-500" />
                  <MacroTile icon={Droplet} label="Fats" value={result.fats} iconColor="text-orange-500" />
                  <MacroTile icon={Wheat} label="Fiber" value={result.fiber} iconColor="text-emerald-600" />
                  <MacroTile icon={Candy} label="Sugar" value={result.sugar} iconColor="text-pink-500" />
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-ink">Detected Ingredients</p>
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-olive-dark hover:text-olive-deep"
                >
                  <Pencil size={12} />
                  {editing ? 'Done editing' : 'Edit / Adjust Ingredients'}
                </button>
              </div>

              <ul className="divide-y divide-cream-200 rounded-2xl border border-cream-300 overflow-hidden">
                {ingredients.map((ing, i) => (
                  <li key={i} className="flex items-center gap-3 px-4 py-2.5 text-sm bg-white">
                    {editing ? (
                      <>
                        <input
                          value={ing.name}
                          onChange={(e) => updateIngredient(i, 'name', e.target.value)}
                          placeholder="Ingredient"
                          className="flex-1 rounded-lg border border-cream-300 px-2.5 py-1.5 text-sm outline-none focus:border-olive"
                        />
                        <input
                          value={ing.qty || ''}
                          onChange={(e) => updateIngredient(i, 'qty', e.target.value)}
                          placeholder="Qty"
                          className="w-24 rounded-lg border border-cream-300 px-2.5 py-1.5 text-sm outline-none focus:border-olive"
                        />
                        <button
                          type="button"
                          onClick={() => removeIngredient(i)}
                          aria-label={`Remove ${ing.name}`}
                          className="text-ink-muted hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 text-ink font-medium">{ing.name}</span>
                        <span className="text-ink-muted">{ing.qty}</span>
                      </>
                    )}
                  </li>
                ))}
              </ul>

              {editing && (
                <button
                  type="button"
                  onClick={addIngredient}
                  className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-olive-dark hover:text-olive-deep"
                >
                  <Plus size={14} />
                  Add ingredient
                </button>
              )}
            </div>

            <p className="mt-8 mb-3 text-sm font-semibold text-ink">What would you like to do?</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleConfirm}
                className="flex items-center justify-center gap-2 rounded-full bg-olive-dark px-6 py-3 font-semibold text-white transition hover:bg-olive-deep"
              >
                <CircleCheck size={18} />
                Make it healthier
              </button>
              <button
                type="button"
                onClick={handleSuperfoods}
                className="flex items-center justify-center gap-2 rounded-full bg-[#FB8D02] px-6 py-3 font-semibold text-white transition hover:opacity-90"
              >
                <Sparkles size={18} />
                Cook it with superfoods
              </button>
              <button
                type="button"
                onClick={handleLeftovers}
                className="flex items-center justify-center gap-2 rounded-full border border-cream-300 bg-white px-6 py-3 font-semibold text-ink transition hover:bg-cream-100"
              >
                <Timer size={18} />
                10-min meal from these
              </button>
              <button
                type="button"
                onClick={handleLog}
                disabled={logged}
                className="flex items-center justify-center gap-2 rounded-full border border-cream-300 bg-white px-6 py-3 font-semibold text-ink transition hover:bg-cream-100 disabled:opacity-70"
              >
                <NotebookPen size={18} />
                {logged ? 'Logged to today' : 'Log calories to today'}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
              {logged ? (
                <button type="button" onClick={() => navigate('/nutrition')} className="font-semibold text-olive-dark hover:text-olive-deep">
                  See today's calories →
                </button>
              ) : <span />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 font-semibold text-ink-soft hover:text-ink"
              >
                <RefreshCw size={14} />
                Scan another
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MacroTile({ icon: Icon, label, value, iconColor }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-cream-100 py-3 px-2 text-center">
      <Icon className={`h-4 w-4 ${iconColor}`} />
      <p className="text-sm font-semibold text-ink leading-tight">{value ?? '—'}</p>
      <p className="text-[10px] uppercase tracking-wide text-ink-muted">{label}</p>
    </div>
  );
}
