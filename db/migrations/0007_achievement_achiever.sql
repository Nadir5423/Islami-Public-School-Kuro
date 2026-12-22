-- IPS Kuro — Achievements: achiever's name + full detail (22 Dec 2026).
-- The admin form now asks for the achiever's name, the achiever's photo
-- (photo_key, already on the table) and a full detail text, shown when a
-- card is opened. Safe to run on a fresh or an existing DB.
ALTER TABLE achievements ADD COLUMN achiever_name TEXT;
ALTER TABLE achievements ADD COLUMN detail TEXT;
