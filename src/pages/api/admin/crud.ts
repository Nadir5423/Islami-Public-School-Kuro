import type { APIRoute } from 'astro';
import { getDb, getEnv, schema, eq } from '../../../lib/db';
import { getSessionCookie, verifySession } from '../../../lib/auth';
// POST { table, action: create|update|delete, id?, fields: {...} }
// Tables: announcements, events, achievements, alumni, founders, gallery_items, history_entries, enquiries(status only), settings, principal, history_meta
const TABLES: Record<string, any> = { announcements: schema.announcements, events: schema.events, achievements: schema.achievements, alumni: schema.alumni, founders: schema.founders, faculty: schema.faculty, gallery_items: schema.galleryItems, history_entries: schema.historyEntries, facebook_media: schema.facebookMedia, enquiries: schema.enquiries, settings: schema.settings, principal: schema.principal, history_meta: schema.historyMeta, books: schema.books };
const TEXT_FIELDS: Record<string, string[]> = {
  announcements: ['title','summary','date','category','photo_key'], events: ['title','summary','date','category','photo_key'],
  achievements: ['title','summary','date','category','photo_key','achiever_name','detail'], alumni: ['name','detail','story','photo_key','country','studying_abroad','prestigious_university'], books: ['class_level','subject','book_title','author_publisher','price'],
  founders: ['name','role','story','photo_key'], faculty: ['name','role','subject','qualification','experience_years','bio','contribution','photo_key','category','years_of_service'],
  gallery_items: ['file_name','webp_name','photo_key','alt_text','caption'],
  history_entries: ['year_label','text'], facebook_media: ['kind','title','duration','views','url'], enquiries: ['status'],
  settings: ['school_name','short_name','motto','location','classes','email','phone','founding_year','facebook_url','vision_text','mission_text','academics_intro','academics_nursery','academics_primary','academics_middle','students_total','students_boys','students_girls','students_total_ever','principal_since','smc_text','scholarship_text'],
  principal: ['name','title','message','photo_key'], history_meta: ['summary','full_text'],
};
function clean(table: string, fields: any) {
  const out: any = {};
  // Defence in depth: admin text fields never legitimately need < or >.
  // Stripping them at save time means a stored <script> / <img onerror>
  // payload can never be reflected raw anywhere (e.g. in a data-*
  // attribute), even if a future template ever used innerHTML.
  for (const k of TEXT_FIELDS[table] || []) if (fields[k] !== undefined) out[k] = String(fields[k]).replace(/[<>]/g, '').slice(0, 4000);
  // facebook_media has no `published` column (its admin UI offers no Hide
  // button by design) — ignore the field instead of a SQL 500.
  if (table !== 'facebook_media' && fields.published !== undefined) out.published = fields.published ? 1 : 0;
  // Faculty: category is a fixed list; experience is a whole number of years.
  if (table === 'faculty') {
    if (out.category !== undefined && !['senior','current','former'].includes(out.category)) delete out.category;
    if (out.experience_years !== undefined) {
      const n = Number(out.experience_years);
      if (out.experience_years === '' || !Number.isFinite(n) || n < 0) delete out.experience_years;
      else out.experience_years = Math.floor(n);
    }
  }
  // Enquiry status is a fixed list — anything else is ignored, never stored.
  if (table === 'enquiries' && out.status !== undefined && !['new','read','replied'].includes(out.status)) delete out.status;
  // Achievements are for current students only (the alumni split was
  // removed 20 Dec 2026 — it duplicated the alumni success stories).
  // Any old 'alumni' value sent in is dropped, never stored.
  if (table === 'achievements' && out.type !== undefined) delete out.type;
  // Studying-abroad is a 0/1 flag, set by the admin only when confirmed.
  if (table === 'alumni' && out.studying_abroad !== undefined) out.studying_abroad = Number(out.studying_abroad) === 1 ? 1 : 0;
  return out;
}
export const POST: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  if (!verifySession(env, getSessionCookie(request))) return new Response(JSON.stringify({ error: 'Not logged in.' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  const body: any = await request.json().catch(() => ({}));
  const table = String(body.table || '');
  const action = String(body.action || '');
  const tbl = TABLES[table];
  if (!tbl) return new Response(JSON.stringify({ error: 'Unknown table.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  const db = getDb(env);
  if (!db) return new Response(JSON.stringify({ error: 'Database (D1) is not configured.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  try {
    if (action === 'create') { const vals: any = { ...clean(table, body.fields || {}) }; if (table !== 'facebook_media') vals.created_at = new Date().toISOString(); const r: any = await db.insert(tbl).values(vals).returning({ id: tbl.id }); return new Response(JSON.stringify({ ok: true, id: r[0]?.id }), { headers: { 'Content-Type': 'application/json' } }); }
    if (action === 'update') { const cleaned = clean(table, body.fields || {}); if (Object.keys(cleaned).length === 0) return new Response(JSON.stringify({ error: 'Nothing to update.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }); const id = Number(body.id); if (!id && table !== 'settings' && table !== 'principal' && table !== 'history_meta') return new Response(JSON.stringify({ error: 'Missing id.' }), { status: 400 }); const whereId = (table === 'settings' || table === 'principal' || table === 'history_meta') ? 1 : id; await db.update(tbl).set(clean(table, body.fields || {})).where(eq(tbl.id, whereId)); return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } }); }
    if (action === 'delete') { const id = Number(body.id); if (!id) return new Response(JSON.stringify({ error: 'Missing id.' }), { status: 400 }); await db.delete(tbl).where(eq(tbl.id, id)); return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } }); }
    return new Response(JSON.stringify({ error: 'Unknown action.' }), { status: 400 });
  } catch (e: any) { return new Response(JSON.stringify({ error: String(e?.message || e) }), { status: 500, headers: { 'Content-Type': 'application/json' } }); }
};
