// DB layer: D1 via Drizzle when the binding exists, seed-data fallback otherwise.
// All queries use Drizzle (prepared statements) — no raw SQL with user input.
import { drizzle } from 'drizzle-orm/d1';
import { eq } from 'drizzle-orm';
import * as schema from '../../db/schema';
import * as seed from './seed-data';
export function getEnv(locals: any): any { return locals?.runtime?.env ?? (globalThis as any).process?.env ?? {}; }
export function getDb(env: any) { return env?.DB ? drizzle(env.DB, { schema }) : null; }
export async function getSettings(env: any) {
  const db = getDb(env);
  if (db) { const rows = await db.select().from(schema.settings).limit(1); if (rows[0]) return rows[0]; }
  return { id: 1, ...seed.SETTINGS, email_status: seed.SETTINGS.email_status, founding_year: seed.SETTINGS.founding_year };
}
export async function getList(env: any, table: any, fallback: any[]) {
  const db = getDb(env);
  if (db) { try { return await db.select().from(table).limit(200); } catch { return fallback; } }
  return fallback;
}
export async function getPrincipal(env: any) {
  const db = getDb(env);
  if (db) { const rows = await db.select().from(schema.principal).limit(1); if (rows[0]) return rows[0]; }
  return seed.PRINCIPAL;
}
export async function getHistory(env: any) {
  const db = getDb(env);
  if (db) {
    const meta = await db.select().from(schema.historyMeta).limit(1);
    const entries = (await db.select().from(schema.historyEntries)).filter((e: any) => e.published !== 0);
    return { summary: meta[0]?.summary ?? seed.HISTORY.summary, full: meta[0]?.full_text ?? seed.HISTORY.full, timeline: entries.length ? entries : seed.HISTORY.timeline };
  }
  return { summary: seed.HISTORY.summary, full: seed.HISTORY.full, timeline: seed.HISTORY.timeline };
}
export async function getFacebookMedia(env: any) {
  const db = getDb(env);
  if (db) { try { const rows = await db.select().from(schema.facebookMedia); if (rows.length) return rows; } catch {} }
  const videos = (seed.FACEBOOK_MEDIA as any).videos ?? [];
  const cover = (seed.FACEBOOK_MEDIA as any).cover_photo;
  return [...videos.map((v: any) => ({ kind: 'video', ...v })), { kind: 'photo', title: 'Cover photo — two-storey school building', url: cover?.facebook_photo_page ?? '' }];
}
export { schema };
export { eq };
