-- ============================================================================
-- Lentera SIMATA v2.2.1 — PostgreSQL Schema (Supabase / Neon / Managed Postgres)
-- Catatan: Backend juga otomatis membuat tabel-tabel ini saat cold start
-- jika belum ada. Berkas ini disediakan bila Anda ingin meninjau atau
-- menjalankannya secara manual di Supabase SQL Editor / Neon SQL Console.
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  email_hash TEXT NOT NULL UNIQUE,
  nip TEXT UNIQUE,
  password_hash TEXT,
  full_name TEXT NOT NULL,
  unit_kerja TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('admin', 'user')) DEFAULT 'user',
  status TEXT NOT NULL CHECK (status IN ('active', 'revoked')) DEFAULT 'active',
  is_super_admin INTEGER NOT NULL DEFAULT 0,
  added_by_uid TEXT NOT NULL DEFAULT 'system',
  added_by_email TEXT NOT NULL DEFAULT 'system',
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at_ms BIGINT NOT NULL,
  created_at_ms BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at_ms);

CREATE TABLE IF NOT EXISTS simulations (
  id TEXT PRIMARY KEY,
  owner_uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  pegawai_name TEXT NOT NULL DEFAULT '',
  status_asn TEXT NOT NULL DEFAULT 'PNS',
  kelompok_jabatan TEXT NOT NULL DEFAULT 'Fungsional',
  jenjang_fungsional TEXT NOT NULL DEFAULT '',
  tipe_instansi TEXT NOT NULL DEFAULT 'Daerah',
  assessment_mode TEXT NOT NULL DEFAULT 'estimasi',
  score_x DOUBLE PRECISION NOT NULL,
  score_y DOUBLE PRECISION NOT NULL,
  talent_score DOUBLE PRECISION NOT NULL,
  box_number INTEGER NOT NULL,
  is_estimated INTEGER NOT NULL DEFAULT 1,
  confidence_score INTEGER NOT NULL DEFAULT 55,
  input_snapshot_json TEXT NOT NULL,
  my_asn_checklist_json TEXT NOT NULL,
  ekinerja_summary_json TEXT,
  supplemental_json TEXT,
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_simulations_owner_updated
  ON simulations(owner_uid, updated_at_ms DESC);

CREATE TABLE IF NOT EXISTS user_drafts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  simulator_draft_json TEXT,
  ekinerja_workspace_json TEXT,
  updated_at_ms BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_by_uid TEXT NOT NULL,
  updated_by_email TEXT NOT NULL,
  updated_at_ms BIGINT NOT NULL
);
