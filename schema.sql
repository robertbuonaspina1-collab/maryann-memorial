CREATE TABLE IF NOT EXISTS items (
  coll TEXT NOT NULL,          -- 'memories' (public when status = published), 'masses' (public), 'inbox' (family only)
  id TEXT NOT NULL,
  data TEXT NOT NULL,          -- JSON
  status TEXT,
  created_at TEXT,
  updated_at TEXT,
  PRIMARY KEY (coll, id)
);
CREATE INDEX IF NOT EXISTS items_coll_status ON items (coll, status, created_at);
