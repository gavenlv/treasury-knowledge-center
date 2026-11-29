-- Level-aware learning paths: every lesson declares a level, and a certification can target
-- a level band (Foundation / Intermediate / Advanced) instead of the whole module.

ALTER TABLE lessons ADD COLUMN level VARCHAR(16) DEFAULT 'INTERMEDIATE' NOT NULL;
ALTER TABLE certifications ADD COLUMN level VARCHAR(16);

CREATE INDEX idx_lessons_level ON lessons (level);
