import type { APIRoute } from 'astro';
import { getDb, getEnv, schema, eq } from '../../../lib/db';
import { getSessionCookie, verifySession } from '../../../lib/auth';
// Admin-only: approve / reject / delete an alumni registration.
// Approve copies the registration into the public `alumni` table
// (published) and marks it approved. "Studying abroad" is NOT set
// from the country here — the admin ticks it on the alumni entry
// afterwards, only when the school has confirmed it.
export const POST: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  if (!verifySession(env, getSessionCookie(request))) return new Response(JSON.stringify({ error: 'Not logged in.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  const body: any = await request.json().catch(() => ({}));
  const action = String(body.action || '');
  const id = Number(body.id);
  if (!id) return new Response(JSON.stringify({ error: 'Missing id.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  const db = getDb(env);
  if (!db) return new Response(JSON.stringify({ error: 'Database (D1) is not configured.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  try {
    if (action === 'delete') { await db.delete(schema.alumniRegistrations).where(eq(schema.alumniRegistrations.id, id)); return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } }); }
    const rows = await db.select().from(schema.alumniRegistrations).where(eq(schema.alumniRegistrations.id, id)).limit(1);
    const reg = rows[0];
    if (!reg) return new Response(JSON.stringify({ error: 'Registration not found.' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    if (action === 'approve') {
      const detail = [reg.qualification, reg.current_work].filter(Boolean).join(' · ');
      await db.insert(schema.alumni).values({ name: reg.name, detail, story: reg.story || '', photo_key: '', country: reg.country || '', studying_abroad: 0, published: 1, created_at: new Date().toISOString() });
      await db.update(schema.alumniRegistrations).set({ status: 'approved' }).where(eq(schema.alumniRegistrations.id, id));
      return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
    }
    if (action === 'reject') {
      await db.update(schema.alumniRegistrations).set({ status: 'rejected' }).where(eq(schema.alumniRegistrations.id, id));
      return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ error: 'Unknown action.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  } catch (e: any) { return new Response(JSON.stringify({ error: String(e?.message || e) }), { status: 500, headers: { 'Content-Type': 'application/json' } }); }
};
