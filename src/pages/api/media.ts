import type { APIRoute } from 'astro';
import { getEnv } from '../../lib/db';
export const GET: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!key || key.includes('..') || key.startsWith('/')) return new Response('Not found', { status: 404 });
  if (!env?.MEDIA) return new Response('Media storage is not configured', { status: 404 });
  const obj: any = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, { headers: { 'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable' } });
};
