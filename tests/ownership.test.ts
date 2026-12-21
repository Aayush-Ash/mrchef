import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { signGuestSession, SESSION_COOKIE } from '@/lib/auth';
import { setStoreForTesting } from '@/lib/db';
import { JsonStore } from '@/lib/db/json-store';
import { enforceRateLimit, resetRateLimits } from '@/lib/rate-limit';
import { demoRecipe, MockProvider } from '@/modules/ai/providers/mock';
import { setProvidersForTesting } from '@/modules/ai/router';
import { POST as generate } from '@/app/api/recipes/generate/route';
import { DELETE as del, GET as getOne, PATCH as patch } from '@/app/api/recipes/[id]/route';
import { GET as list } from '@/app/api/recipes/route';
import { GET as getProfile, PATCH as patchProfile } from '@/app/api/profile/route';

const base = 'http://localhost:3000';
const store = new JsonStore(mkdtempSync(path.join(tmpdir(), 'lm-own-')));

const req = async (url: string, user: string | null, init: { method?: string; body?: unknown } = {}) => {
  const headers = new Headers({ 'content-type': 'application/json', host: 'localhost:3000' });
  if (user) headers.set('cookie', `${SESSION_COOKIE}=${await signGuestSession(user)}`);
  return new NextRequest(`${base}${url}`, { method: init.method ?? 'GET', headers, body: init.body ? JSON.stringify(init.body) : undefined });
};
const ctx = <P>(params: P) => ({ params: Promise.resolve(params) });

beforeAll(() => {
  setStoreForTesting(store);
  setProvidersForTesting({ primary: new MockProvider([demoRecipe('Chickpea skillet')]), fallback: null });
});
afterAll(() => {
  setStoreForTesting(null);
  setProvidersForTesting(null);
});

describe('ownership and auth through the API routes', () => {
  let recipeId = '';

  it('creates a guest session cookie on first request', async () => {
    const res = await list(await req('/api/recipes', null), ctx({}));
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toMatch(new RegExp(`${SESSION_COOKIE}=`));
    expect(res.headers.get('set-cookie')).toMatch(/HttpOnly/i);
  });

  it('a forged or tampered cookie does not get someone else\'s data', async () => {
    const headers = new Headers({ cookie: `${SESSION_COOKIE}=not-a-real-token`, host: 'localhost:3000' });
    const res = await list(new NextRequest(`${base}/api/recipes`, { headers }), ctx({}));
    const body = await res.json();
    expect(body.data).toEqual([]);
  });

  it('user A creates a recipe', async () => {
    const res = await generate(await req('/api/recipes/generate', 'g_alice', { method: 'POST', body: { dish: 'Chickpea skillet' } }), ctx({}));
    const body = await res.json();
    expect(res.status).toBe(200);
    recipeId = body.data.id;
    expect(body.data.user_id).toBe('g_alice');
  });

  it('user B cannot read, change or delete it, and does not see it listed', async () => {
    expect((await getOne(await req(`/api/recipes/${recipeId}`, 'g_bob'), ctx({ id: recipeId }))).status).toBe(404);
    expect((await patch(await req(`/api/recipes/${recipeId}`, 'g_bob', { method: 'PATCH', body: { dish_name: 'Mine now' } }), ctx({ id: recipeId }))).status).toBe(404);
    expect((await del(await req(`/api/recipes/${recipeId}`, 'g_bob', { method: 'DELETE' }), ctx({ id: recipeId }))).status).toBe(404);
    const listed = await (await list(await req('/api/recipes', 'g_bob'), ctx({}))).json();
    expect(listed.data).toEqual([]);
  });

  it('user A still has it, unchanged', async () => {
    const body = await (await getOne(await req(`/api/recipes/${recipeId}`, 'g_alice'), ctx({ id: recipeId }))).json();
    expect(body.data.dish_name).toMatch(/Chickpea Skillet/);
  });

  it('servings change scales amounts and recalculates nutrition', async () => {
    const before = (await (await getOne(await req(`/api/recipes/${recipeId}`, 'g_alice'), ctx({ id: recipeId }))).json()).data;
    const res = await patch(await req(`/api/recipes/${recipeId}`, 'g_alice', { method: 'PATCH', body: { servings: 4 } }), ctx({ id: recipeId }));
    const after = (await res.json()).data;
    expect(after.servings).toBe(4);
    const chickpeas = (r: { ingredients: { name: string; amount: number }[] }) => r.ingredients.find((i) => /chickpeas/i.test(i.name))!.amount;
    expect(chickpeas(after)).toBe(chickpeas(before) * 2);
    expect(Math.abs(after.calories - before.calories)).toBeLessThanOrEqual(2);
  });

  it('profiles are per user', async () => {
    await patchProfile(await req('/api/profile', 'g_alice', { method: 'PATCH', body: { allergies: ['Peanut'] } }), ctx({}));
    const bob = await (await getProfile(await req('/api/profile', 'g_bob'), ctx({}))).json();
    expect(bob.data.allergies).toEqual([]);
  });

  it('blocks cross-site writes', async () => {
    const headers = new Headers({ 'content-type': 'application/json', host: 'localhost:3000', origin: 'https://evil.example' });
    headers.set('cookie', `${SESSION_COOKIE}=${await signGuestSession('g_alice')}`);
    const res = await del(new NextRequest(`${base}/api/recipes/${recipeId}`, { method: 'DELETE', headers }), ctx({ id: recipeId }));
    expect(res.status).toBe(403);
  });

  it('rejects an invalid request body with 400', async () => {
    const res = await generate(await req('/api/recipes/generate', 'g_alice', { method: 'POST', body: { dish: '' } }), ctx({}));
    expect(res.status).toBe(400);
  });
});

describe('rate limits', () => {
  it('per user', () => {
    resetRateLimits();
    for (let i = 0; i < 8; i++) enforceRateLimit('generate', 'u1', `ip${i}`, 1000);
    expect(() => enforceRateLimit('generate', 'u1', 'ip-x', 1000)).toThrow(/Too many requests/);
    // another user is unaffected
    expect(() => enforceRateLimit('generate', 'u2', 'ip-y', 1000)).not.toThrow();
  });

  it('per IP across users', () => {
    resetRateLimits();
    for (let i = 0; i < 20; i++) enforceRateLimit('generate', `user${i}`, '1.2.3.4', 1000);
    expect(() => enforceRateLimit('generate', 'fresh-user', '1.2.3.4', 1000)).toThrow(/Too many requests/);
  });
});
