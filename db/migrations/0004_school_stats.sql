-- IPS Kuro — School at a Glance, SMC, scholarships, achievement split,
-- students abroad, alumni registrations (20 Dec 2026 feedback spec).
-- Safe to run on a fresh or an existing DB (columns added once; the
-- backfill UPDATEs only touch rows whose new column is still NULL).
-- Settings: student numbers + principal-since + SMC + scholarship text.
ALTER TABLE settings ADD COLUMN students_total TEXT;
ALTER TABLE settings ADD COLUMN students_boys TEXT;
ALTER TABLE settings ADD COLUMN students_girls TEXT;
ALTER TABLE settings ADD COLUMN students_total_ever TEXT;
ALTER TABLE settings ADD COLUMN principal_since TEXT;
ALTER TABLE settings ADD COLUMN smc_text TEXT;
ALTER TABLE settings ADD COLUMN scholarship_text TEXT;
-- Achievements: 'student' (current students) or 'alumni'.
ALTER TABLE achievements ADD COLUMN type TEXT DEFAULT 'student';
UPDATE achievements SET type = 'student' WHERE type IS NULL OR type = '';
-- Alumni: country + studying-abroad flag (only confirmed abroad students
-- appear on /abroad — see the page code).
ALTER TABLE alumni ADD COLUMN country TEXT;
ALTER TABLE alumni ADD COLUMN studying_abroad INTEGER DEFAULT 0;
UPDATE alumni SET studying_abroad = 0 WHERE studying_abroad IS NULL;
-- Alumni registrations: public form submissions. status is
-- 'pending' | 'approved' | 'rejected'. Nothing here is ever shown
-- on the public site until an admin approves it (see
-- src/pages/api/admin/registrations.ts).
CREATE TABLE IF NOT EXISTS alumni_registrations (id INTEGER PRIMARY KEY AUTOINCREMENT, reference_number TEXT NOT NULL, name TEXT NOT NULL, batch TEXT NOT NULL, last_class TEXT NOT NULL, qualification TEXT NOT NULL, current_work TEXT NOT NULL, country TEXT, phone TEXT, email TEXT, story TEXT, status TEXT DEFAULT 'pending', created_at TEXT);
CREATE INDEX IF NOT EXISTS idx_alumni_reg_status ON alumni_registrations(status);
CREATE INDEX IF NOT EXISTS idx_alumni_reg_ref ON alumni_registrations(reference_number);
CREATE INDEX IF NOT EXISTS idx_achievements_type ON achievements(type);
CREATE INDEX IF NOT EXISTS idx_alumni_abroad ON alumni(studying_abroad);
