/**
 * Browser-side fetch for the app's own /api routes. Same-origin, so the
 * httpOnly session cookie goes along automatically. Never throws: problems
 * come back as { success: false, error }.
 */
export interface ApiResult<T = unknown> {
  success: boolean;
  status?: number;
  data?: T;
  error?: string;
  details?: unknown;
  [key: string]: unknown;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function apiFetch<T = unknown>(
  path: string,
  { method = 'GET', body, timeoutMs = 30000, retries }: { method?: string; body?: unknown; timeoutMs?: number; retries?: number } = {},
): Promise<ApiResult<T>> {
  const attempts = (retries ?? (method === 'GET' ? 1 : 0)) + 1;
  let lastError = 'Network error.';
  for (let i = 0; i < attempts; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(path, {
        method,
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (res.status === 413) {
        return { success: false, status: 413, error: 'That upload is too large. Please try a smaller photo.' };
      }
      const data = (await res.json().catch(() => ({}))) as ApiResult<T>;
      if (res.ok) return { ...data, success: data.success ?? true, status: res.status };
      if (res.status < 500) return { ...data, success: false, status: res.status, error: data.error || `Request failed (${res.status}).` };
      lastError = data.error || `Server error (${res.status}).`;
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        lastError = 'The server took too long to respond.';
      } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        lastError = 'You appear to be offline. Check your internet connection.';
      } else {
        lastError = 'Could not reach the server. Check your connection or try refreshing the page.';
      }
    } finally {
      clearTimeout(timer);
    }
    if (i < attempts - 1) await sleep(800 * (i + 1));
  }
  return { success: false, error: lastError };
}
