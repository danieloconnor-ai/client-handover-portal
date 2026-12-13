CREATE TABLE IF NOT EXISTS sessions (
  operator TEXT PRIMARY KEY,
  client TEXT UNIQUE NOT NULL,
  closed INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
