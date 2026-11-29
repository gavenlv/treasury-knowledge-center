-- Lessons gain a lifecycle status so publishers can draft, publish and retire them.
ALTER TABLE lessons ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE';
