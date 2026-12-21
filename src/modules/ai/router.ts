/**
 * Chooses the model provider. AI_PROVIDER picks the primary (default gemini).
 * The fallback is used only when AI_FALLBACK_PROVIDER is set, and only when
 * the primary fails to answer (timeout, quota, outage). It is never used to
 * get around a failed safety or schema check.
 */
import 'server-only';
import { env, type ProviderName } from '@/lib/env';
import { ProviderError, unavailable } from '@/lib/errors';
import { GeminiProvider } from './providers/gemini';
import { MockProvider } from './providers/mock';
import { NemotronProvider } from './providers/nemotron';
import type { AIProvider } from './providers/types';

export interface ProviderPlan {
  primary: AIProvider | null;
  fallback: AIProvider | null;
  /** Why the primary couldn't be created (missing key). */
  primaryProblem?: string;
}

let testPlan: ProviderPlan | null = null;
let cached: { key: string; plan: ProviderPlan } | null = null;

/** Tests swap in fake providers here. */
export function setProvidersForTesting(plan: ProviderPlan | null) {
  testPlan = plan;
}

export function createProvider(name: ProviderName): AIProvider {
  switch (name) {
    case 'gemini':
      return new GeminiProvider();
    case 'nemotron':
      return new NemotronProvider();
    case 'mock':
      return new MockProvider();
  }
}

export function getProviders(): ProviderPlan {
  if (testPlan) return testPlan;
  const key = [env.aiProvider, env.aiFallbackProvider, Boolean(env.geminiKey), Boolean(env.nvidiaKey), env.nemotronModel, env.geminiModels.join()].join('|');
  if (cached?.key === key) return cached.plan;

  let primary: AIProvider | null = null;
  let primaryProblem: string | undefined;
  try {
    primary = createProvider(env.aiProvider);
  } catch (err) {
    primaryProblem = err instanceof Error ? err.message : String(err);
  }
  let fallback: AIProvider | null = null;
  const fb = env.aiFallbackProvider;
  if (fb && fb !== env.aiProvider) {
    try {
      fallback = createProvider(fb);
    } catch {
      fallback = null;
    }
  }
  const plan = { primary, fallback, primaryProblem };
  cached = { key, plan };
  return plan;
}

export interface Routed<T> {
  result: T;
  provider: AIProvider;
  usedFallback: boolean;
  primaryError?: ProviderError;
}

/** Runs a task on the primary provider, and on the configured fallback if the primary fails to answer. */
export async function runWithFallback<T>(task: (p: AIProvider) => Promise<T>, opts: { needsVision?: boolean } = {}): Promise<Routed<T>> {
  const { primary, fallback, primaryProblem } = getProviders();
  const usable = (p: AIProvider | null): p is AIProvider => Boolean(p) && (!opts.needsVision || p!.supportsVision);
  const first = usable(primary) ? primary : null;
  const second = usable(fallback) ? fallback : null;

  if (!first && !second) {
    throw unavailable(
      primaryProblem
        ? `The AI provider isn't set up on the server (${primaryProblem}).`
        : opts.needsVision
          ? 'No configured AI provider can read photos.'
          : 'No AI provider is configured.',
    );
  }
  if (!first) return { result: await task(second!), provider: second!, usedFallback: true };

  try {
    return { result: await task(first), provider: first, usedFallback: false };
  } catch (err) {
    if (!(err instanceof ProviderError) || !second) throw err;
    return { result: await task(second), provider: second, usedFallback: true, primaryError: err };
  }
}

/** For the health endpoint: what's configured, without revealing keys. */
export function providerStatus() {
  const plan = getProviders();
  return {
    primary: plan.primary ? { name: plan.primary.name, model: plan.primary.model } : null,
    primaryProblem: plan.primaryProblem ?? null,
    fallback: plan.fallback ? { name: plan.fallback.name, model: plan.fallback.model } : null,
  };
}
