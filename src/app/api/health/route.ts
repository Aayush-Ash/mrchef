import { connection, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { supabaseConfigured } from '@/lib/supabase';
import { providerStatus } from '@/modules/ai/router';

/** GET /api/health: which providers and store are configured (never the keys). */
export async function GET() {
  await connection();
  return NextResponse.json({
    ok: true,
    ai: providerStatus(),
    store: env.dataStore,
    supabaseConfigured: supabaseConfigured(),
    sessionSecretConfigured: env.sessionSecret.length >= 32,
    imageGeneration: env.imageGeneration,
    usda: Boolean(env.usdaKey),
    vercel: Boolean(process.env.VERCEL),
  });
}
