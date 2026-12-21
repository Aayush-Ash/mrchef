/**
 * NVIDIA Nemotron through NVIDIA's OpenAI-compatible endpoint
 * (integrate.api.nvidia.com/v1/chat/completions). Optional alternate provider.
 * Model id(s) from NEMOTRON_MODEL; list available ids with GET /v1/models.
 */
import 'server-only';
import { env } from '@/lib/env';
import { ProviderError } from '@/lib/errors';
import { extractJson } from '../json';
import type {
  AIProvider, ChatTurn, JsonTaskInput, JsonTaskOutput, NutritionQueryInput, RecipeOutput, RecipePromptInput,
} from './types';

interface ChatResponse {
  choices?: { message?: { content?: string | null; reasoning_content?: string | null }; finish_reason?: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: string } | string;
  detail?: string;
}

const RETRY_NEXT_MODEL = new Set([404, 410, 429, 500, 502, 503, 504]);

export class NemotronProvider implements AIProvider {
  readonly name = 'nemotron' as const;
  readonly supportsVision = false;
  private readonly models: string[];
  private preferred = 0;
  /** Set after the endpoint rejects response_format for this model. */
  private noResponseFormat = false;

  constructor(
    private readonly key = env.nvidiaKey,
    modelOrModels: string | string[] = env.nemotronModels,
    private readonly baseUrl = env.nvidiaBaseUrl,
    private readonly timeoutMs = env.aiTimeoutMs,
  ) {
    if (!key) throw new ProviderError('nemotron', 'NVIDIA_API_KEY is not set.', null, false);
    this.models = Array.isArray(modelOrModels) ? modelOrModels : [modelOrModels];
  }

  get model() {
    return this.models[this.preferred] ?? this.models[0];
  }

  private async chatOne(
    model: string,
    messages: { role: string; content: string }[],
    opts: { json?: object | true; maxTokens?: number; timeoutMs?: number },
  ) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? this.timeoutMs);
    const started = Date.now();
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: 0.4,
      top_p: 0.95,
      max_tokens: opts.maxTokens ?? 6000,
      stream: false,
      // Reasoning off: we want the JSON, not the thinking, and it is much faster.
      chat_template_kwargs: { enable_thinking: false },
    };
    if (opts.json && !this.noResponseFormat) {
      body.response_format = typeof opts.json === 'object'
        ? { type: 'json_schema', json_schema: { name: 'recipe', schema: opts.json } }
        : { type: 'json_object' };
    }
    try {
      let res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${this.key}` },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: 'no-store',
      });
      if ((res.status === 400 || res.status === 422) && body.response_format) {
        // Model doesn't support constrained output: ask again with the schema in the prompt only.
        this.noResponseFormat = true;
        delete body.response_format;
        res = await fetch(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${this.key}` },
          body: JSON.stringify(body),
          signal: controller.signal,
          cache: 'no-store',
        });
      }
      const data = (await res.json().catch(() => ({}))) as ChatResponse;
      if (!res.ok) {
        const msg = (typeof data.error === 'string' ? data.error : data.error?.message) || data.detail || `NVIDIA error ${res.status}`;
        throw new ProviderError('nemotron', msg, res.status, res.status === 429 || res.status >= 500);
      }
      const content = data.choices?.[0]?.message?.content ?? '';
      return { content, data, model, latencyMs: Date.now() - started };
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      const aborted = (err as Error)?.name === 'AbortError';
      throw new ProviderError('nemotron', aborted ? 'Nemotron timed out.' : 'Could not reach NVIDIA.', null, true);
    } finally {
      clearTimeout(timer);
    }
  }

  private async chat(messages: { role: string; content: string }[], opts: { json?: object | true; maxTokens?: number; timeoutMs?: number }) {
    const order = [...this.models.slice(this.preferred), ...this.models.slice(0, this.preferred)];
    let last: ProviderError | null = null;
    for (const model of order) {
      try {
        const result = await this.chatOne(model, messages, opts);
        this.preferred = this.models.indexOf(model);
        return result;
      } catch (err) {
        last = err instanceof ProviderError ? err : new ProviderError('nemotron', String(err), null, true);
        const retired = /end of life|no longer available|not found|deprecated/i.test(last.message);
        if (!(last.status === null || RETRY_NEXT_MODEL.has(last.status) || retired)) throw last;
      }
    }
    throw last ?? new ProviderError('nemotron', 'No Nemotron model is configured.', null, false);
  }

  async generateJson(input: JsonTaskInput): Promise<JsonTaskOutput> {
    if (input.image) throw new ProviderError('nemotron', 'This Nemotron model does not read images.', null, false);
    const { content, data, model, latencyMs } = await this.chat(
      [
        { role: 'system', content: `${input.system}\nReturn only one JSON object. No markdown, no explanations.` },
        { role: 'user', content: input.prompt },
      ],
      { json: input.jsonSchema ?? true, timeoutMs: input.timeoutMs },
    );
    let parsed: unknown;
    try {
      parsed = extractJson(content);
    } catch {
      throw new ProviderError('nemotron', 'Nemotron returned text that is not JSON.', null, true);
    }
    return {
      data: parsed,
      provider: 'nemotron',
      model,
      latencyMs,
      inputTokens: data.usage?.prompt_tokens,
      outputTokens: data.usage?.completion_tokens,
    };
  }

  generateRecipe(input: RecipePromptInput): Promise<RecipeOutput> {
    return this.generateJson({ system: input.system, prompt: input.prompt, jsonSchema: input.jsonSchema });
  }

  async answerNutritionQuery(input: NutritionQueryInput): Promise<string> {
    const messages = [{ role: 'system', content: input.system }, ...input.messages.map((m: ChatTurn) => ({ role: m.role, content: m.content }))];
    const { content } = await this.chat(messages, { maxTokens: 1200, timeoutMs: Math.min(this.timeoutMs, 60000) });
    const text = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    if (!text) throw new ProviderError('nemotron', 'Nemotron returned an empty answer.', null, true);
    return text;
  }
}
