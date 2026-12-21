import type { ProviderName } from '@/lib/env';

export interface ProviderMeta {
  provider: ProviderName;
  model: string;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
}

/** Prompt for a structured recipe. Built by the orchestrator. */
export interface RecipePromptInput {
  system: string;
  prompt: string;
  /** JSON Schema for providers that can constrain output. */
  jsonSchema?: object;
}

/** Parsed (not yet validated) JSON from the model plus call metadata. */
export interface RecipeOutput extends ProviderMeta {
  data: unknown;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface NutritionQueryInput {
  system: string;
  messages: ChatTurn[];
}

export interface JsonTaskInput {
  system: string;
  prompt: string;
  jsonSchema?: object;
  image?: { data: string; mimeType: string };
  timeoutMs?: number;
}

export interface JsonTaskOutput extends ProviderMeta {
  data: unknown;
}

/** The interface every model provider implements (architecture brief, "AI provider contract"). */
export interface AIProvider {
  readonly name: ProviderName;
  readonly model: string;
  readonly supportsVision: boolean;
  generateRecipe(input: RecipePromptInput): Promise<RecipeOutput>;
  answerNutritionQuery(input: NutritionQueryInput): Promise<string>;
  /** Any other structured task (ingredient swap, meal estimate, photo analysis). */
  generateJson(input: JsonTaskInput): Promise<JsonTaskOutput>;
  /** Dish photo. Returns a data URL, or null when the provider can't make images. */
  generateImage?(prompt: string): Promise<string | null>;
}
