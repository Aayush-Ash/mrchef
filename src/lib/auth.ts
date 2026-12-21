/**
 * Authentication for every API request.
 * - Supabase Auth: "Authorization: Bearer <access token>" when Supabase is configured.
 * - Guest: a signed, httpOnly session cookie (HS256 JWT) created on first visit,
 *   so each browser gets its own private account without signing up.
 */
import 'server-only';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { jwtVerify, SignJWT } from 'jose';
import type { NextRequest } from 'next/server';
import type { SessionUser } from '@/types/user';
import { env } from './env';
import { unauthorized, unavailable } from './errors';
import { verifySupabaseToken } from './supabase';

export const SESSION_COOKIE = 'lm_session';
const SESSION_DAYS = 365;

export type AuthedUser = SessionUser & { accessToken?: string };

const g = globalThis as unknown as { __leanmenuSecret?: Promise<Uint8Array> };

/** SESSION_SECRET, or in development a random secret kept in DATA_DIR so sessions survive restarts. */
function sessionKey(): Promise<Uint8Array> {
  g.__leanmenuSecret ??= (async () => {
    if (env.sessionSecret) {
      if (env.sessionSecret.length < 32) throw unavailable('SESSION_SECRET must be at least 32 characters.');
      return new TextEncoder().encode(env.sessionSecret);
    }
    if (env.isProd) throw unavailable('SESSION_SECRET is not set on the server.');
    const file = path.resolve(env.dataDir, '.session-secret');
    try {
      return new TextEncoder().encode((await readFile(file, 'utf8')).trim());
    } catch {
      const secret = randomBytes(32).toString('hex');
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, secret, { encoding: 'utf8', mode: 0o600 });
      console.warn(`[auth] SESSION_SECRET not set; created a development secret in ${file}.`);
      return new TextEncoder().encode(secret);
    }
  })().catch((err) => {
    g.__leanmenuSecret = undefined;
    throw err;
  });
  return g.__leanmenuSecret;
}

export async function signGuestSession(userId: string): Promise<string> {
  return new SignJWT({ kind: 'guest' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(await sessionKey());
}

async function readGuestSession(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, await sessionKey(), { algorithms: ['HS256'] });
    return typeof payload.sub === 'string' && payload.sub.startsWith('g_') ? payload.sub : null;
  } catch {
    return null;
  }
}

export interface AuthResult {
  user: AuthedUser;
  /** A new guest session token to set as a cookie on the response. */
  newSession?: string;
}

export async function authenticate(req: NextRequest): Promise<AuthResult> {
  const header = req.headers.get('authorization');
  if (header?.toLowerCase().startsWith('bearer ')) {
    const token = header.slice(7).trim();
    const sb = await verifySupabaseToken(token);
    if (!sb) throw unauthorized('Your sign-in has expired. Please sign in again.');
    return { user: { id: sb.id, kind: 'supabase', email: sb.email, accessToken: token } };
  }

  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (cookie) {
    const id = await readGuestSession(cookie);
    if (id) return { user: { id, kind: 'guest' } };
  }

  if (!env.allowGuestSessions) throw unauthorized('Please sign in.');
  const id = `g_${crypto.randomUUID()}`;
  return { user: { id, kind: 'guest' }, newSession: await signGuestSession(id) };
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_DAYS * 24 * 60 * 60,
};
