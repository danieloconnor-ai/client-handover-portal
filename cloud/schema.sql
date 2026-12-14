CREATE TABLE IF NOT EXISTS sessions (
  operator TEXT PRIMARY KEY,
  client TEXT UNIQUE NOT NULL,
  closed INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  opened INTEGER,
  withdrawn INTEGER,
  corrected INTEGER,
  acknowledged INTEGER,
  owner TEXT,
  automation TEXT,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
