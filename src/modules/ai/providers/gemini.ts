/**
 * Google Gemini over REST (generateContent). The key stays on the server.
 * Models are tried in the order given by GEMINI_MODELS; the first that answers
 * is remembered for later calls.
 */
import 'server-only';
import { env } from '@/lib/env';
import { ProviderError } from '@/lib/errors';
import { extractJson } from '../json';
import type {
  AIProvider, JsonTaskInput, JsonTaskOutput, NutritionQueryInput, RecipeOutput, RecipePromptInput,
} from './types';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const RETRY_NEXT_MODEL = new Set([404, 429, 500, 502, 503, 504]);

interface GeminiPart { text?: string; thought?: boolean; inlineData?: { mimeType?: string; data?: string }; inline_data?: { mime_type?: string; data?: string } }
interface GeminiResponse {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
}

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini' as const;
  readonly supportsVision = true;
  private preferred = 0;
  /** Set after a 400 that looks like the schema/thinking fields were rejected. */
  private plainJsonMode = false;

  constructor(
    private readonly key = env.geminiKey,
    private readonly models = env.geminiModels,
    private readonly timeoutMs = env.aiTimeoutMs,
  ) {
    if (!key) throw new ProviderError('gemini', 'GEMINI_API_KEY is not set.', null, false);
  }

  get model() {
    return this.models[this.preferred] ?? this.models[0];
  }

  private async call(model: string, body: object, timeoutMs: number): Promise<GeminiResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${BASE}/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.key },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as GeminiResponse;
      if (!res.ok) {
        const msg = data.error?.message || `Gemini error ${res.status}`;
        throw new ProviderError('gemini', msg, res.status, res.status === 429 || res.status >= 500);
      }
      return data;
    } catch (err) {
      if (err instanceof ProviderError) throw err;
      const aborted = (err as Error)?.name === 'AbortError';
      throw new ProviderError('gemini', aborted ? 'Gemini timed out.' : 'Could not reach Gemini.', null, true);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Tries each configured model in turn; returns the first good response. */
  private async run(makeBody: (plain: boolean) => object, timeoutMs: number) {
    const order = [...this.models.slice(this.preferred), ...this.models.slice(0, this.preferred)];
    let last: ProviderError | null = null;
    for (let idx = 0; idx < order.length; idx++) {
      const model = order[idx];
      const hasNext = idx < order.length - 1;
      const callTimeout = hasNext ? Math.min(timeoutMs, 25000) : timeoutMs;
      const started = Date.now();
      try {
        let data: GeminiResponse;
        try {
          data = await this.call(model, makeBody(this.plainJsonMode), callTimeout);
        } catch (err) {
          // Older models reject responseJsonSchema / thinkingLevel with a 400: retry once in plain JSON mode.
          if (err instanceof ProviderError && err.status === 400 && !this.plainJsonMode && /schema|thinking|field|unknown name|invalid json payload/i.test(err.message)) {
            this.plainJsonMode = true;
            data = await this.call(model, makeBody(true), callTimeout);
          } else throw err;
        }
        this.preferred = this.models.indexOf(model);
        return { data, model, latencyMs: Date.now() - started };
      } catch (err) {
        last = err instanceof ProviderError ? err : new ProviderError('gemini', String(err), null, true);
        if (!(last.status === null || RETRY_NEXT_MODEL.has(last.status))) throw last;
      }
    }
    throw last ?? new ProviderError('gemini', 'No Gemini model is configured.', null, false);
  }

  private static text(data: GeminiResponse): string {
    if (data.promptFeedback?.blockReason) {
      throw new ProviderError('gemini', `Gemini blocked the request (${data.promptFeedback.blockReason}).`, null, false);
    }
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    return parts.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
  }

  async generateJson(input: JsonTaskInput): Promise<JsonTaskOutput> {
    const parts: object[] = [{ text: input.prompt }];
    if (input.image) parts.push({ inline_data: { mime_type: input.image.mimeType, data: input.image.data } });
    const makeBody = (plain: boolean) => ({
      systemInstruction: { parts: [{ text: input.system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: plain
        ? { responseMimeType: 'application/json' }
        : {
            responseMimeType: 'application/json',
            ...(input.jsonSchema ? { responseJsonSchema: input.jsonSchema } : {}),
            thinkingConfig: { thinkingLevel: 'low' },
          },
    });
    const { data, model, latencyMs } = await this.run(makeBody, input.timeoutMs ?? this.timeoutMs);
    const text = GeminiProvider.text(data);
    let parsed: unknown;
    try {
      parsed = extractJson(text);
    } catch {
      throw new ProviderError('gemini', 'Gemini returned text that is not JSON.', null, true);
    }
    return {
      data: parsed,
      provider: 'gemini',
      model,
      latencyMs,
      inputTokens: data.usageMetadata?.promptTokenCount,
      outputTokens: data.usageMetadata?.candidatesTokenCount,
    };
  }

  generateRecipe(input: RecipePromptInput): Promise<RecipeOutput> {
    return this.generateJson({ system: input.system, prompt: input.prompt, jsonSchema: input.jsonSchema });
  }

  async answerNutritionQuery(input: NutritionQueryInput): Promise<string> {
    const makeBody = (plain: boolean) => ({
      systemInstruction: { parts: [{ text: input.system }] },
      contents: input.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: plain ? {} : { thinkingConfig: { thinkingLevel: 'low' } },
    });
    const { data } = await this.run(makeBody, Math.min(this.timeoutMs, 45000));
    const text = GeminiProvider.text(data);
    if (!text) throw new ProviderError('gemini', 'Gemini returned an empty answer.', null, true);
    return text;
  }

  async generateImage(prompt: string): Promise<string | null> {
    for (const model of env.geminiImageModels) {
      try {
        const data = await this.call(model, {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['IMAGE'] },
        }, 90000);
        const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data || p.inline_data?.data);
        const inline = part?.inlineData ?? (part?.inline_data ? { mimeType: part.inline_data.mime_type, data: part.inline_data.data } : null);
        if (inline?.data) return `data:${inline.mimeType || 'image/png'};base64,${inline.data}`;
      } catch (err) {
        if (err instanceof ProviderError && (err.status === 404 || err.status === 429 || err.status === 503)) continue;
        throw err;
      }
    }
    return null;
  }
}
