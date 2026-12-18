import type { APIRoute } from 'astro';
import { getDb, getEnv, schema } from '../../lib/db';
export const POST: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  const form = await request.formData();
  const name = String(form.get('name') || '').trim();
  const phone = String(form.get('phone') || '').trim();
  const child_name = String(form.get('child_name') || '').trim();
  const grade = String(form.get('grade') || '').trim();
  const message = String(form.get('message') || '').trim();
  // Name the bad fields so the Contact page can show a message under each
  // one (and a summary at the top), instead of one generic line.
  const bad: string[] = [];
  if (name.length < 2 || name.length > 100) bad.push('name');
  if (phone.length < 7 || phone.length > 20) bad.push('phone');
  if (message.length < 3 || message.length > 2000) bad.push('message');
  if (bad.length) {
    return new Response(null, { status: 303, headers: { Location: '/contact?error=' + encodeURIComponent('Please fill in your name, a valid phone number and a message.') + '&fields=' + bad.join(',') } });
  }
  const db = getDb(env);
  const ref = 'IPS-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const created = new Date().toISOString();
  if (!db) return new Response(null, { status: 303, headers: { Location: '/contact?error=' + encodeURIComponent('Database is not configured yet (D1 binding missing).') } });
  await db.insert(schema.enquiries).values({ reference_number: ref, name, phone, child_name, grade, message, status: 'new', created_at: created });
  return new Response(null, { status: 303, headers: { Location: '/contact?ref=' + encodeURIComponent(ref) } });
};
