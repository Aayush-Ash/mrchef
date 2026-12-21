/**
 * Wrapper for every API route: authenticate, check the origin on writes,
 * rate-limit, run, and turn errors into JSON with the right status.
 * Responses: { success: true, data } or { success: false, error }.
 */
import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { NextResponse, type NextRequest } from 'next/server';
import { ZodError, type ZodType } from 'zod';
import { authenticate, SESSION_COOKIE, sessionCookieOptions, type AuthedUser } from './auth';
import { getStore, type Store } from './db';
import { AppError, badRequest, forbidden, ProviderError } from './errors';
import { enforceRateLimit, type LimitName } from './rate-limit';

export interface Ctx<P> {
  req: NextRequest;
  user: AuthedUser;
  ip: string;
  params: P;
  store: Store;
}

export function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? 'local';
}

/** Blocks cross-site writes: a browser always sends Origin on POST/PATCH/DELETE. */
function checkOrigin(req: NextRequest) {
  if (req.method === 'GET' || req.method === 'HEAD') return;
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    if (new URL(origin).host !== host) throw forbidden('Cross-site request blocked.');
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw forbidden('Cross-site request blocked.');
  }
}

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    const res = NextResponse.json({ success: false, error: err.message, details: err.details ?? undefined }, { status: err.status });
    const retry = (err.details as { retryAfterSec?: number } | undefined)?.retryAfterSec;
    if (err.status === 429 && retry) res.headers.set('Retry-After', String(retry));
    return res;
  }
  if (err instanceof ZodError) {
    return NextResponse.json({ success: false, error: err.issues[0]?.message ?? 'Invalid request.' }, { status: 400 });
  }
  if (err instanceof ProviderError) {
    console.error(`[ai:${err.provider}]`, err.status, err.message);
    const busy = err.status === 429 || err.status === 503;
    return NextResponse.json(
      { success: false, error: busy ? 'The AI service is busy right now. Please try again in a minute.' : "The AI service didn't answer. Please try again." },
      { status: busy ? 503 : 502 },
    );
  }
  console.error('[api] unexpected error', err);
  return NextResponse.json({ success: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
}

export function route<P = Record<string, never>>(limit: LimitName, fn: (ctx: Ctx<P>) => Promise<unknown>) {
  return async (req: NextRequest, context: { params: Promise<P> }): Promise<Response> => {
    let newSession: string | undefined;
    try {
      checkOrigin(req);
      const auth = await authenticate(req);
      newSession = auth.newSession;
      const ip = clientIp(req);
      enforceRateLimit(limit, auth.user.id, ip);
      const params = (context?.params ? await context.params : {}) as P;
      const data = await fn({ req, user: auth.user, ip, params, store: getStore(auth.user) });
      const res = data instanceof NextResponse ? data : NextResponse.json({ success: true, data });
      if (newSession) res.cookies.set(SESSION_COOKIE, newSession, sessionCookieOptions);
      return res;
    } catch (err) {
      // Let Next.js's own control-flow errors (e.g. "this route is dynamic" during build) through.
      unstable_rethrow(err);
      const res = errorResponse(err);
      if (newSession) res.cookies.set(SESSION_COOKIE, newSession, sessionCookieOptions);
      return res;
    }
  };
}

/** Parses and validates a JSON body. */
export async function readJson<T>(req: NextRequest, schema: ZodType<T>, maxBytes = 1_000_000): Promise<T> {
  const len = Number(req.headers.get('content-length') ?? 0);
  if (len > maxBytes) throw badRequest('The request is too large.');
  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > maxBytes) throw badRequest('The request is too large.');
    body = text ? JSON.parse(text) : {};
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw badRequest('The request body is not valid JSON.');
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw badRequest(parsed.error.issues[0]?.message ?? 'Invalid request.', parsed.error.issues.slice(0, 5));
  return parsed.data;
}
