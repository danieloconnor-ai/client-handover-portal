-- Existing sessions table only. Apply once before the new Worker.
ALTER TABLE sessions ADD COLUMN opened INTEGER;
ALTER TABLE sessions ADD COLUMN withdrawn INTEGER;
ALTER TABLE sessions ADD COLUMN corrected INTEGER;
ALTER TABLE sessions ADD COLUMN acknowledged INTEGER;
ALTER TABLE sessions ADD COLUMN owner TEXT;
