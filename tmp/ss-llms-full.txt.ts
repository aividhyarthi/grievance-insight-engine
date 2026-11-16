import type { APIRoute } from 'astro';
import { buildLlmsFull } from '../lib/ai-content';

export const GET: APIRoute = async () =>
  new Response(await buildLlmsFull(), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
