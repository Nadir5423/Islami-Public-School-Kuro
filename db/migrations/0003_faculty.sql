-- IPS Kuro — Faculty table (18 Dec 2026). Safe to run on a fresh or an existing DB.
-- category is 'senior' (senior faculty), 'current' (current faculty) or 'former'
-- (old faculty who contributed to the school). No real names seeded — see
-- db/seed.sql placeholders, all marked TO CONFIRM.
CREATE TABLE IF NOT EXISTS faculty (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, role TEXT, subject TEXT, qualification TEXT, experience_years INTEGER, bio TEXT, contribution TEXT, photo_key TEXT, category TEXT DEFAULT 'current', years_of_service TEXT, published INTEGER DEFAULT 1, created_at TEXT);
CREATE INDEX IF NOT EXISTS idx_faculty_category ON faculty(category);
CREATE INDEX IF NOT EXISTS idx_faculty_published ON faculty(published);
