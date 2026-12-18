import type { APIRoute } from 'astro';
import { getEnv } from '../../../lib/db';
import { getSessionCookie, verifySession } from '../../../lib/auth';
import { ALLOWED_TYPES, MAX_UPLOAD_BYTES, safeKey } from '../../../lib/media';
export const POST: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  if (!verifySession(env, getSessionCookie(request))) return new Response(JSON.stringify({ error: 'Not logged in.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  if (!env?.MEDIA) return new Response(JSON.stringify({ error: 'R2 bucket (MEDIA) is not configured. Create the bucket and bind it, then try again.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  const form = await request.formData();
  const file: any = form.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') return new Response(JSON.stringify({ error: 'No file uploaded.' }), { status: 400 });
  if (!ALLOWED_TYPES.includes(file.type)) return new Response(JSON.stringify({ error: 'Only JPEG, PNG, WebP and GIF images are allowed.' }), { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return new Response(JSON.stringify({ error: 'File is too large (max 5 MB).' }), { status: 400 });
  const key = safeKey(file.name || 'image.jpg');
  await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  return new Response(JSON.stringify({ ok: true, key, url: `/api/media?key=${encodeURIComponent(key)}` }), { headers: { 'Content-Type': 'application/json' } });
};
