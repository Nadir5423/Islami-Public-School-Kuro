-- IPS Kuro — Alumni at prestigious universities (20 Dec 2026).
-- Alumni Achievements duplicated the Alumni Success Stories, so the
-- alumni split of achievements is removed (see the Achievements page
-- and home page, which are now student achievements only). In its
-- place, an alumnus can be listed as studying at a prestigious
-- university: set prestigious_university in the admin dashboard only
-- when the school has confirmed it. No university is seeded — names
-- come only from the school.
ALTER TABLE alumni ADD COLUMN prestigious_university TEXT;
CREATE INDEX IF NOT EXISTS idx_alumni_university ON alumni(prestigious_university);
