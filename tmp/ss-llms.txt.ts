import type { APIRoute } from 'astro';
import { buildLlmsTxt } from '../lib/ai-content';

export const GET: APIRoute = async () =>
  new Response(await buildLlmsTxt(), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
