/**
 * Server-side configuration. Provider keys are read here and nowhere else;
 * none of these are NEXT_PUBLIC_, so they never reach browser code.
 */
import 'server-only';

const list = (v: string | undefined, fallback: string) =>
  (v && v.trim() ? v : fallback).split(',').map((s) => s.trim()).filter(Boolean);

const int = (v: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number.parseInt(String(v ?? ''), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export type ProviderName = 'gemini' | 'nemotron' | 'mock';

const provider = (v: string | undefined, fallback: ProviderName | null): ProviderName | null => {
  const s = String(v ?? '').trim().toLowerCase();
  if (s === 'gemini' || s === 'nemotron' || s === 'mock') return s;
  if (s === 'none' || s === 'off') return null;
  return fallback;
};

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV ?? 'development';
  },
  get isProd() {
    return process.env.NODE_ENV === 'production';
  },

  // AI providers
  get aiProvider(): ProviderName {
    return provider(process.env.AI_PROVIDER, 'gemini') ?? 'gemini';
  },
  /** Uses explicit AI_FALLBACK_PROVIDER, or falls back to nemotron automatically when NVIDIA_API_KEY is set. */
  get aiFallbackProvider(): ProviderName | null {
    const raw = process.env.AI_FALLBACK_PROVIDER;
    if (raw !== undefined && raw.trim() !== '') return provider(raw, null);
    if (this.aiProvider === 'gemini' && this.nvidiaKey) return 'nemotron';
    return null;
  },
  get geminiKey() {
    return (process.env.GEMINI_API_KEY ?? '').trim();
  },
  get geminiModels() {
    return list(process.env.GEMINI_MODELS, 'gemini-3.8-flash,gemini-3.5-flash-lite');
  },
  get geminiVisionModels() {
    return list(process.env.GEMINI_VISION_MODELS, process.env.GEMINI_MODELS || 'gemini-3.8-flash,gemini-3.5-flash-lite');
  },
  get geminiImageModels() {
    return list(process.env.GEMINI_IMAGE_MODELS, 'gemini-3.1-flash-image');
  },
  get nvidiaKey() {
    return (process.env.NVIDIA_API_KEY ?? '').trim();
  },
  get nvidiaBaseUrl() {
    return (process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1').replace(/\/$/, '');
  },
  get nemotronModels() {
    const defaults = ['nvidia/nemotron-3.5-super-vl-120b-a12b', 'nvidia/nemotron-3.5-lightning-30b-a3b'];
    const configured = list(process.env.NEMOTRON_MODEL, '');
    return [...new Set([...configured, ...defaults])];
  },
  get nemotronModel() {
    return this.nemotronModels[0];
  },
  get aiTimeoutMs() {
    return int(process.env.AI_TIMEOUT_MS, 60000, 5000, 180000);
  },
  /** Total generation attempts per request (first try + regenerations). Capped at 3. */
  get recipeMaxAttempts() {
    return int(process.env.RECIPE_MAX_ATTEMPTS, 2, 1, 3);
  },
  /** Dish photos need a billed Gemini key; off unless IMAGE_GENERATION=gemini. */
  get imageGeneration() {
    return process.env.IMAGE_GENERATION === 'gemini';
  },

  // Nutrition data
  get usdaKey() {
    return (process.env.USDA_API_KEY ?? '').trim();
  },

  // Auth / sessions
  get sessionSecret() {
    return (process.env.SESSION_SECRET ?? '').trim();
  },
  get allowGuestSessions() {
    return process.env.ALLOW_GUEST_SESSIONS !== 'false';
  },

  // Storage
  get supabaseUrl() {
    return (process.env.SUPABASE_URL ?? '').trim().replace(/\/$/, '');
  },
  get supabaseServiceKey() {
    return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  },
  get supabaseAnonKey() {
    return (process.env.SUPABASE_ANON_KEY ?? '').trim();
  },
  get dataStore(): 'json' | 'supabase' {
    const explicit = (process.env.DATA_STORE ?? '').trim().toLowerCase();
    if (explicit === 'supabase') return 'supabase';
    if (explicit === 'json') return 'json';
    return this.supabaseUrl && this.supabaseServiceKey ? 'supabase' : 'json';
  },
  get dataDir() {
    return process.env.DATA_DIR || '.data';
  },
};
