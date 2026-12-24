-- Vitrine's museum. Words live here, pictures in Workers KV.
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  key TEXT NOT NULL,                 -- SHA-256 of the maker's secret key
  maker TEXT NOT NULL,
  title TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  words TEXT NOT NULL DEFAULT '',
  wall TEXT NOT NULL DEFAULT 'midnight',
  next TEXT,                         -- new words, waiting for the curator (JSON)
  made_at INTEGER NOT NULL,
  hung INTEGER NOT NULL DEFAULT 0,   -- works on public view
  last INTEGER NOT NULL DEFAULT 0    -- when the newest of them went up
);
CREATE INDEX IF NOT EXISTS rooms_last ON rooms (last DESC) WHERE hung > 0;

CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  room TEXT NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  state TEXT NOT NULL,               -- waiting, hung, declined or down
  note TEXT NOT NULL DEFAULT '',     -- the curator's words to the maker
  rev INTEGER NOT NULL DEFAULT 1,    -- goes up with every new label, so nothing unseen gets approved
  title TEXT NOT NULL,
  year TEXT NOT NULL DEFAULT '',
  made TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  words TEXT NOT NULL DEFAULT '',
  frame TEXT NOT NULL DEFAULT 'gold',
  mount INTEGER NOT NULL DEFAULT 0,
  w INTEGER NOT NULL,
  h INTEGER NOT NULL,
  bytes INTEGER NOT NULL DEFAULT 0,  -- both pictures together
  place INTEGER NOT NULL DEFAULT 0,  -- order along the wall
  sent_at INTEGER NOT NULL,
  hung_at INTEGER,
  moved_at INTEGER NOT NULL          -- when the state last changed
);
CREATE INDEX IF NOT EXISTS works_room ON works (room, place);
CREATE INDEX IF NOT EXISTS works_state ON works (state, moved_at);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  work TEXT NOT NULL REFERENCES works (id) ON DELETE CASCADE,
  why TEXT NOT NULL,
  at INTEGER NOT NULL
);

-- How often one address did something today. The address is kept only as a salted hash and goes after two days.
CREATE TABLE IF NOT EXISTS tally (
  who TEXT NOT NULL,
  what TEXT NOT NULL,
  day INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (who, what, day)
) WITHOUT ROWID;

-- Pictures that still have to leave KV.
CREATE TABLE IF NOT EXISTS bin (id TEXT PRIMARY KEY) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS facts (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID;
