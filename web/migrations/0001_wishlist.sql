-- One row for each address. Nothing here says who the person is or where they came from.
CREATE TABLE wishlist (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(email) BETWEEN 6 AND 254),
  -- Which consent sentence the person agreed to. The words are in src/consent.json.
  consent TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
) STRICT;

CREATE INDEX wishlist_created_at ON wishlist (created_at);
