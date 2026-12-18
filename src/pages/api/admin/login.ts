import type { APIRoute } from 'astro';
import { getEnv } from '../../../lib/db';
import { checkPassword, loginAllowed, recordLoginAttempt, signSession, sessionCookieHeader, isHttps } from '../../../lib/auth';
export const POST: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!loginAllowed(ip)) return new Response(JSON.stringify({ error: 'Too many login attempts. Try again in 15 minutes.' }), { status: 429, headers: { 'Content-Type': 'application/json' } });
  let password = '';
  try { const form = await request.formData(); password = String(form.get('password') || ''); } catch { return new Response(JSON.stringify({ error: 'Send the password as a form.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }); }
  const ok = checkPassword(env, password);
  recordLoginAttempt(ip, ok);
  if (!ok) return new Response(JSON.stringify({ error: 'Wrong password.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json', 'Set-Cookie': sessionCookieHeader(signSession(env), isHttps(request)) } });
};
