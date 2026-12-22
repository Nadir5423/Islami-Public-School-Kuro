import type { APIRoute } from 'astro';
import { getDb, getEnv, schema } from '../../lib/db';
// Public alumni registration: saves a PENDING registration and returns
// a reference number. Nothing is published — an admin must approve it
// in the dashboard first (see /api/admin/registrations).
export const POST: APIRoute = async ({ request, locals }) => {
  const env = getEnv(locals);
  const form = await request.formData().catch(() => new FormData());
  const clean = (k: string) => String(form.get(k) || '').replace(/[<>]/g, '').trim().slice(0, 4000);
  const name = clean('name').slice(0, 100);
  const batch = clean('batch').slice(0, 50);
  const last_class = clean('last_class').slice(0, 50);
  const qualification = clean('qualification').slice(0, 100);
  const current_work = clean('current_work').slice(0, 100);
  const country = clean('country').slice(0, 100);
  const phone = clean('phone').slice(0, 20);
  const email = clean('email').slice(0, 100);
  const story = clean('story').slice(0, 500);
  const bad: string[] = [];
  if (name.length < 2) bad.push('name');
  if (batch.length < 2) bad.push('batch');
  if (last_class.length < 1) bad.push('last_class');
  if (qualification.length < 2) bad.push('qualification');
  if (current_work.length < 2) bad.push('current_work');
  if (phone && (phone.length < 7 || phone.length > 20)) bad.push('phone');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad.push('email');
  if (bad.length) {
    return new Response(null, { status: 303, headers: { Location: '/alumni/register?error=' + encodeURIComponent('Please fill in all the required fields.') + '&fields=' + bad.join(',') } });
  }
  const db = getDb(env);
  const ref = 'ALU-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  if (!db) return new Response(null, { status: 303, headers: { Location: '/alumni/register?error=' + encodeURIComponent('Database is not configured yet (D1 binding missing).') } });
  await db.insert(schema.alumniRegistrations).values({ reference_number: ref, name, batch, last_class, qualification, current_work, country, phone, email, story, status: 'pending', created_at: new Date().toISOString() });
  return new Response(null, { status: 303, headers: { Location: '/alumni/register?ref=' + encodeURIComponent(ref) } });
};
