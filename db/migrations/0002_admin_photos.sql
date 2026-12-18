-- IPS Kuro — admin rebuild (17 Dec 2026): photo for announcements/events/achievements/gallery,
-- Vision & Mission + Academics text in settings. Safe to run on a fresh or an existing DB.
ALTER TABLE announcements ADD COLUMN photo_key TEXT;
ALTER TABLE events ADD COLUMN photo_key TEXT;
ALTER TABLE achievements ADD COLUMN photo_key TEXT;
ALTER TABLE gallery_items ADD COLUMN photo_key TEXT;
ALTER TABLE settings ADD COLUMN vision_text TEXT;
ALTER TABLE settings ADD COLUMN mission_text TEXT;
ALTER TABLE settings ADD COLUMN academics_intro TEXT;
ALTER TABLE settings ADD COLUMN academics_nursery TEXT;
ALTER TABLE settings ADD COLUMN academics_primary TEXT;
ALTER TABLE settings ADD COLUMN academics_middle TEXT;
