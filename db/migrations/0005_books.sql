-- IPS Kuro — Books & syllabus (20 Dec 2026 feedback spec).
-- One row per book. class_level is a free-text label such as
-- 'Nursery', 'Primary' or 'Middle (Classes 6–8)' so the admin can use
-- the school's own class names. No books are seeded — titles, authors
-- and prices come only from the school.
CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY AUTOINCREMENT, class_level TEXT NOT NULL, subject TEXT, book_title TEXT NOT NULL, author_publisher TEXT, price TEXT, published INTEGER DEFAULT 1, created_at TEXT);
CREATE INDEX IF NOT EXISTS idx_books_class ON books(class_level);
CREATE INDEX IF NOT EXISTS idx_books_published ON books(published);
