import { connection, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { providerStatus } from '@/modules/ai/router';

/** GET /api/health: which providers and store are configured (never the keys). */
export async function GET() {
  await connection();
  return NextResponse.json({
    ok: true,
    ai: providerStatus(),
    store: env.dataStore,
    imageGeneration: env.imageGeneration,
    usda: Boolean(env.usdaKey),
  });
}
