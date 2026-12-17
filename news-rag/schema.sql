CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  url TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  section TEXT,
  published_at TEXT,
  updated_at TEXT NOT NULL,
  access TEXT NOT NULL CHECK(access IN ('public','premium')),
  approved_for_answers INTEGER NOT NULL DEFAULT 0 CHECK(approved_for_answers IN (0,1))
);
CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  ordinal INTEGER NOT NULL,
  text TEXT NOT NULL,
  UNIQUE(article_id,ordinal)
);
CREATE VIRTUAL TABLE IF NOT EXISTS chunk_search USING fts5(chunk_id UNINDEXED, text);
CREATE INDEX IF NOT EXISTS articles_visibility ON articles(access,approved_for_answers,updated_at);

CREATE TABLE IF NOT EXISTS chunk_vectors (
  chunk_id TEXT PRIMARY KEY REFERENCES chunks(id) ON DELETE CASCADE,
  model TEXT NOT NULL,
  dims INTEGER NOT NULL,
  vector_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS conversations (
  session_id TEXT NOT NULL,
  brand TEXT NOT NULL,
  messages_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (session_id, brand)
);

CREATE TABLE IF NOT EXISTS ingest_runs (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  source TEXT NOT NULL,
  items_processed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);
