// Admin auth: password hash in env, stateless HMAC-signed session cookie.
// No plain-text password is stored in the repo. Rate limiting is in-memory
// per isolate (Cloudflare isolates are short-lived) — also enable Cloudflare
// WAF rate limiting on /api/admin/login in production (see DEPLOY.md).
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
export function sha256Hex(s: string): string { return createHash('sha256').update(s, 'utf8').digest('hex'); }
let fallback = '';
function secret(env: any): string { return env?.SESSION_SECRET || env?.ADMIN_PASSWORD_HASH || (fallback ||= randomBytes(32).toString('hex')); }
export function signSession(env: any): string {
  const rand = `${Date.now() + 7 * 864e5}-${randomBytes(24).toString('hex')}`;
  const sig = createHmac('sha256', secret(env)).update(rand).digest('hex');
  return `${rand}.${sig}`;
}
export function verifySession(env: any, token: string | null | undefined): boolean {
  if (!token) return false;
  const [rand, sig] = token.split('.');
  if (!rand || !sig || !(Number(rand.split('-')[0]) > Date.now())) return false;
  const expected = createHmac('sha256', secret(env)).update(rand).digest('hex');
  try { return timingSafeEqual(Buffer.from(sig), Buffer.from(expected)); } catch { return false; }
}
export function checkPassword(env: any, password: string): boolean {
  const hash = env?.ADMIN_PASSWORD_HASH;
  if (!hash) return false;
  const got = sha256Hex(password);
  try { return timingSafeEqual(Buffer.from(got), Buffer.from(String(hash).toLowerCase())); } catch { return false; }
}
const attempts = new Map<string, { count: number; resetAt: number }>();
export function loginAllowed(ip: string): boolean {
  const now = Date.now(); const a = attempts.get(ip);
  if (!a || now > a.resetAt) { attempts.set(ip, { count: 0, resetAt: now + 15 * 60 * 1000 }); return true; }
  return a.count < 5;
}
export function recordLoginAttempt(ip: string, ok: boolean): void {
  const a = attempts.get(ip) || { count: 0, resetAt: Date.now() + 15 * 60 * 1000 };
  if (ok) { attempts.delete(ip); return; }
  a.count += 1; attempts.set(ip, a);
}
export function getSessionCookie(request: Request): string | null {
  const m = request.headers.get('cookie')?.match(/(?:^|;\s*)ips_admin=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}
// Secure is only set on https (Cloudflare Pages). On local http dev a Secure
// cookie is never sent back by the browser, so login would never stick.
export function sessionCookieHeader(token: string, secure = true): string {
  return `ips_admin=${encodeURIComponent(token)}; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax; Path=/; Max-Age=${7 * 24 * 3600}`;
}
export function clearSessionCookieHeader(secure = true): string {
  return `ips_admin=; HttpOnly;${secure ? ' Secure;' : ''} SameSite=Lax; Path=/; Max-Age=0`;
}
export function isHttps(request: Request): boolean {
  try { return new URL(request.url).protocol === 'https:'; } catch { return false; }
}
export function csrfToken(env: any): string {
  return createHmac('sha256', secret(env)).update('csrf').digest('hex').slice(0, 32);
}
export function csrfValid(env: any, t: string | null | undefined): boolean {
  if (!t) return false;
  try { return timingSafeEqual(Buffer.from(t), Buffer.from(csrfToken(env))); } catch { return false; }
}
