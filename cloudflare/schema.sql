ook-- Cloudflare D1 Schema for Srivari Dasudu (Text Database & Media Metadata)
-- Run locally:  npx wrangler d1 execute srivari_dasudu_db --local --file=./cloudflare/schema.sql
-- Run remote:   npx wrangler d1 execute srivari_dasudu_db --remote --file=./cloudflare/schema.sql

CREATE TABLE IF NOT EXISTS documents (
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (collection, id)
);

CREATE INDEX IF NOT EXISTS idx_documents_collection
  ON documents (collection, updated_at DESC);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'video')),
  provider TEXT NOT NULL CHECK (provider IN ('cloudflare-r2', 'cloudflare-stream', 'external')),
  url TEXT NOT NULL,
  stream_uid TEXT,
  r2_key TEXT,
  folder TEXT,
  filename TEXT,
  mime_type TEXT,
  size_bytes INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_media_assets_kind
  ON media_assets (kind, created_at DESC);

