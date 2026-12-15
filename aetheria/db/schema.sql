-- Private server-side schema; do not expose it through the Supabase Data API.
CREATE SCHEMA IF NOT EXISTS aetheria;
CREATE TABLE IF NOT EXISTS aetheria.accounts (
  id UUID PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  character JSONB NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  session_hash TEXT UNIQUE,
  session_expires TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
