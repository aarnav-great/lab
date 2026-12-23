-- Gift trees and the gifts under them.
CREATE TABLE IF NOT EXISTS trees (
  id              TEXT PRIMARY KEY,         -- short public id used in the share link
  name            TEXT NOT NULL,            -- e.g. "Riya's tree"
  owner_name      TEXT NOT NULL,
  owner_key_hash  TEXT NOT NULL,            -- SHA-256 of the private owner key (the key itself is never stored)
  email           TEXT,                     -- for gift alerts only; optional
  email_verified  INTEGER NOT NULL DEFAULT 0,
  confirm_code    TEXT,
  tz              TEXT NOT NULL,            -- owner's time zone, e.g. Asia/Kolkata
  reveal_at       INTEGER NOT NULL,         -- ms: 25 Dec 00:00 in the owner's time zone
  look            TEXT NOT NULL,            -- JSON: colours, topper, lights...
  created_at      INTEGER NOT NULL,
  last_notified_at INTEGER NOT NULL DEFAULT 0,
  ip_hash         TEXT
);

CREATE TABLE IF NOT EXISTS gifts (
  id         TEXT PRIMARY KEY,
  tree_id    TEXT NOT NULL REFERENCES trees(id) ON DELETE CASCADE,
  sender     TEXT NOT NULL,
  anonymous  INTEGER NOT NULL DEFAULT 0,
  message    TEXT NOT NULL,
  wrap       TEXT NOT NULL,                 -- JSON: paper, pattern, ribbon, shape, sticker
  created_at INTEGER NOT NULL,
  opened_at  INTEGER,
  ip_hash    TEXT
);
CREATE INDEX IF NOT EXISTS gifts_tree ON gifts(tree_id, created_at);
CREATE INDEX IF NOT EXISTS gifts_ip ON gifts(ip_hash, created_at);
CREATE INDEX IF NOT EXISTS trees_ip ON trees(ip_hash, created_at);
