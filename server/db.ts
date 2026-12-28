import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import { SUPER_ADMIN_EMAIL, normalizeEmail } from '../src/lib/accessControl.ts';

export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'revoked';
export type DbDialect = 'postgres' | 'sqlite';

export interface DbUserRow {
  id: string;
  email: string;
  email_hash: string;
  nip: string | null;
  password_hash: string | null;
  full_name: string;
  unit_kerja: string;
  notes: string;
  role: UserRole;
  status: UserStatus;
  is_super_admin: number;
  added_by_uid: string;
  added_by_email: string;
  created_at_ms: number | string;
  updated_at_ms: number | string;
}

export interface DbSimulationRow {
  id: string;
  owner_uid: string;
  label: string;
  pegawai_name: string;
  status_asn: string;
  kelompok_jabatan: string;
  jenjang_fungsional: string;
  tipe_instansi: string;
  assessment_mode: string;
  score_x: number;
  score_y: number;
  talent_score: number;
  box_number: number;
  is_estimated: number;
  confidence_score: number;
  input_snapshot_json: string;
  my_asn_checklist_json: string;
  ekinerja_summary_json: string | null;
  supplemental_json: string | null;
  created_at_ms: number | string;
  updated_at_ms: number | string;
}

export interface DbAppSettingRow {
  setting_key: string;
  value_json: string;
  updated_by_uid: string;
  updated_by_email: string;
  updated_at_ms: number | string;
}

export interface DbUserDraftRow {
  user_id: string;
  simulator_draft_json: string | null;
  ekinerja_workspace_json: string | null;
  updated_at_ms: number | string;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase(), 'utf8').digest('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

/**
 * Converts SQLite-style `?` positional parameters to PostgreSQL `$1, $2, ...`
 * while safely ignoring `?` characters inside single-quoted SQL string literals.
 */
export function convertPlaceholdersToPg(sql: string): string {
  let out = '';
  let paramIdx = 0;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "'";
        i += 1;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (ch === '?' && !inSingleQuote) {
      paramIdx += 1;
      out += `$${paramIdx}`;
      continue;
    }
    out += ch;
  }

  return out;
}

export interface AppDatabase {
  dialect: DbDialect;
  dbLabel: string;
  jwtSecret: string;
  superAdminEmail: string;
  ensureReady: () => Promise<void>;
  queryOne: <T>(sql: string, params?: unknown[]) => Promise<T | undefined>;
  queryAll: <T>(sql: string, params?: unknown[]) => Promise<T[]>;
  execute: (sql: string, params?: unknown[]) => Promise<{ changes: number }>;
  close: () => Promise<void>;
}

const POSTGRES_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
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
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at_ms BIGINT NOT NULL,
    created_at_ms BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at_ms)`,
  `CREATE TABLE IF NOT EXISTS simulations (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_simulations_owner_updated ON simulations(owner_uid, updated_at_ms DESC)`,
  `CREATE TABLE IF NOT EXISTS user_drafts (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    simulator_draft_json TEXT,
    ekinerja_workspace_json TEXT,
    updated_at_ms BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    setting_key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_by_uid TEXT NOT NULL,
    updated_by_email TEXT NOT NULL,
    updated_at_ms BIGINT NOT NULL
  )`,
];

const SQLITE_SCHEMA_SQL = `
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
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at_ms INTEGER NOT NULL,
  created_at_ms INTEGER NOT NULL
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
  score_x REAL NOT NULL,
  score_y REAL NOT NULL,
  talent_score REAL NOT NULL,
  box_number INTEGER NOT NULL,
  is_estimated INTEGER NOT NULL DEFAULT 1,
  confidence_score INTEGER NOT NULL DEFAULT 55,
  input_snapshot_json TEXT NOT NULL,
  my_asn_checklist_json TEXT NOT NULL,
  ekinerja_summary_json TEXT,
  supplemental_json TEXT,
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_simulations_owner_updated
  ON simulations(owner_uid, updated_at_ms DESC);

CREATE TABLE IF NOT EXISTS user_drafts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  simulator_draft_json TEXT,
  ekinerja_workspace_json TEXT,
  updated_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_by_uid TEXT NOT NULL,
  updated_by_email TEXT NOT NULL,
  updated_at_ms INTEGER NOT NULL
);
`;

function stripSurroundingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function resolvePostgresUrl(env: NodeJS.ProcessEnv = process.env): string | null {
  const exactKeys = [
    'DATABASE_URL_POOLED',
    'POSTGRES_URL',
    'DATABASE_URL',
    'POSTGRES_PRISMA_URL',
    'DATABASE_URL_UNPOOLED',
    'POSTGRES_URL_NON_POOLING',
  ];

  for (const key of exactKeys) {
    const raw = env[key];
    if (!raw) continue;
    const cleaned = stripSurroundingQuotes(raw);
    if (/^postgres(ql)?:\/\//i.test(cleaned)) {
      return cleaned;
    }
  }

  // Fallback: support Vercel Marketplace custom Connection Name prefixes
  // (e.g., STORAGE_DATABASE_URL, STORAGE_POSTGRES_URL, NEON_DATABASE_URL, SUPABASE_POSTGRES_URL)
  const prefixedKeys = Object.keys(env)
    .filter((k) => /_(DATABASE_URL_POOLED|POSTGRES_URL|DATABASE_URL|POSTGRES_PRISMA_URL|DATABASE_URL_UNPOOLED|POSTGRES_URL_NON_POOLING)$/i.test(k))
    .sort();

  for (const key of prefixedKeys) {
    const raw = env[key];
    if (!raw) continue;
    const cleaned = stripSurroundingQuotes(raw);
    if (/^postgres(ql)?:\/\//i.test(cleaned)) {
      return cleaned;
    }
  }

  return null;
}

function listDbEnvDiagnostics(env: NodeJS.ProcessEnv = process.env): string {
  const related = Object.keys(env)
    .filter((k) => /(DATABASE|POSTGRES|SUPABASE|NEON|STORAGE)/i.test(k))
    .sort();
  if (related.length === 0) {
    return 'Tidak ada variabel DATABASE/POSTGRES yang terdeteksi pada deployment ini.';
  }
  return `Variabel terkait yang terdeteksi: ${related.join(', ')} (pastikan nilainya berupa URI postgresql://...).`;
}

function shouldUsePgSsl(connectionString: string): boolean | { rejectUnauthorized: false } {
  if (
    process.env.PGSSLMODE === 'disable' ||
    /sslmode=disable/i.test(connectionString) ||
    /@(localhost|127\.0\.0\.1)(:|\/)/i.test(connectionString)
  ) {
    return false;
  }
  return { rejectUnauthorized: false };
}

async function seedBootstrapData(db: AppDatabase): Promise<void> {
  const superAdminEmail = db.superAdminEmail;
  const superAdminPassword = process.env.ADMIN_PASSWORD?.trim() || 'AdminSimata2026!';
  const superAdminName = process.env.ADMIN_NAME?.trim() || 'Admin Utama Sistem';
  const superAdminNip = process.env.ADMIN_NIP?.trim() || null;

  const existingSuper = await db.queryOne<{ id: string; password_hash: string | null }>(
    'SELECT id, password_hash FROM users WHERE email = ?',
    [superAdminEmail],
  );

  const now = Date.now();
  if (!existingSuper) {
    await db.execute(
      `INSERT INTO users (
        id, email, email_hash, nip, password_hash, full_name, unit_kerja, notes,
        role, status, is_super_admin, added_by_uid, added_by_email, created_at_ms, updated_at_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'admin', 'active', 1, 'system', ?, ?, ?)
      ON CONFLICT (email) DO NOTHING`,
      [
        generateId('usr'),
        superAdminEmail,
        sha256Hex(superAdminEmail),
        superAdminNip,
        hashPassword(superAdminPassword),
        superAdminName,
        'Administrator Portal',
        'Akun Admin Utama bawaan sistem (terlindungi permanen)',
        superAdminEmail,
        now,
        now,
      ],
    );
  } else {
    await db.execute(
      `UPDATE users
       SET role = 'admin', status = 'active', is_super_admin = 1,
           password_hash = COALESCE(password_hash, ?), updated_at_ms = ?
       WHERE id = ?`,
      [hashPassword(superAdminPassword), now, existingSuper.id],
    );
  }

  let jwtSecret = process.env.JWT_SECRET?.trim() || '';
  if (!jwtSecret || jwtSecret === 'CHANGE_ME_TO_A_RANDOM_64_CHAR_SECRET') {
    const secretRow = await db.queryOne<{ value_json: string }>(
      'SELECT value_json FROM app_settings WHERE setting_key = ?',
      ['internal_jwt_secret'],
    );
    if (secretRow) {
      try {
        jwtSecret = String(JSON.parse(secretRow.value_json));
      } catch {
        jwtSecret = '';
      }
    }
    if (!jwtSecret) {
      jwtSecret = crypto.randomBytes(48).toString('hex');
      await db.execute(
        `INSERT INTO app_settings (setting_key, value_json, updated_by_uid, updated_by_email, updated_at_ms)
         VALUES ('internal_jwt_secret', ?, 'system', ?, ?)
         ON CONFLICT (setting_key) DO NOTHING`,
        [JSON.stringify(jwtSecret), superAdminEmail, now],
      );
      const reread = await db.queryOne<{ value_json: string }>(
        'SELECT value_json FROM app_settings WHERE setting_key = ?',
        ['internal_jwt_secret'],
      );
      if (reread) {
        try {
          jwtSecret = String(JSON.parse(reread.value_json));
        } catch {
          // keep generated secret
        }
      }
    }
  }
  db.jwtSecret = jwtSecret;

  // Prune expired sessions
  await db.execute('DELETE FROM sessions WHERE expires_at_ms < ?', [now]);
}

function createPostgresDatabase(connectionString: string): AppDatabase {
  const pool = new Pool({
    connectionString,
    ssl: shouldUsePgSsl(connectionString),
    max: 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  });

  try {
    attachDatabasePool(pool);
  } catch {
    // Safe no-op outside Vercel Fluid Compute
  }

  const superAdminEmail = normalizeEmail(process.env.ADMIN_EMAIL || SUPER_ADMIN_EMAIL);
  let initPromise: Promise<void> | null = null;

  const db: AppDatabase = {
    dialect: 'postgres',
    dbLabel: 'PostgreSQL (Cloud/Managed)',
    jwtSecret: process.env.JWT_SECRET?.trim() || '',
    superAdminEmail,

    ensureReady: async () => {
      if (!initPromise) {
        initPromise = (async () => {
          for (const stmt of POSTGRES_SCHEMA_STATEMENTS) {
            await pool.query(stmt);
          }
          await seedBootstrapData(db);
        })().catch((err) => {
          initPromise = null;
          throw err;
        });
      }
      await initPromise;
    },

    queryOne: async <T>(sql: string, params: unknown[] = []): Promise<T | undefined> => {
      const result = await pool.query(convertPlaceholdersToPg(sql), params);
      return result.rows[0] as T | undefined;
    },

    queryAll: async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
      const result = await pool.query(convertPlaceholdersToPg(sql), params);
      return result.rows as T[];
    },

    execute: async (sql: string, params: unknown[] = []): Promise<{ changes: number }> => {
      const result = await pool.query(convertPlaceholdersToPg(sql), params);
      return { changes: result.rowCount ?? 0 };
    },

    close: async () => {
      await pool.end();
    },
  };

  return db;
}

function createSqliteDatabase(customPath?: string): AppDatabase {
  const dbPath =
    customPath ??
    process.env.DATABASE_PATH?.trim() ??
    path.resolve(process.cwd(), 'data', 'lentera-simata.db');

  const superAdminEmail = normalizeEmail(process.env.ADMIN_EMAIL || SUPER_ADMIN_EMAIL);
  let sqliteInstance: import('node:sqlite').DatabaseSync | null = null;
  let initPromise: Promise<void> | null = null;

  const getSqlite = () => {
    if (!sqliteInstance) {
      throw new Error('Database SQLite belum diinisialisasi.');
    }
    return sqliteInstance;
  };

  const db: AppDatabase = {
    dialect: 'sqlite',
    dbLabel: dbPath,
    jwtSecret: process.env.JWT_SECRET?.trim() || '',
    superAdminEmail,

    ensureReady: async () => {
      if (!initPromise) {
        initPromise = (async () => {
          if (process.env.VERCEL === '1' && dbPath !== ':memory:') {
            throw new Error(
              `Konfigurasi database PostgreSQL (DATABASE_URL atau POSTGRES_URL) belum valid pada Environment Variables Vercel. ${listDbEnvDiagnostics()}`,
            );
          }
          if (dbPath !== ':memory:') {
            fs.mkdirSync(path.dirname(dbPath), { recursive: true });
          }
          const { DatabaseSync } = await import('node:sqlite');
          const sqlite = new DatabaseSync(dbPath);
          if (dbPath !== ':memory:') {
            sqlite.exec('PRAGMA journal_mode = WAL;');
          }
          sqlite.exec('PRAGMA foreign_keys = ON;');
          sqlite.exec(SQLITE_SCHEMA_SQL);
          sqliteInstance = sqlite;
          await seedBootstrapData(db);
        })().catch((err) => {
          initPromise = null;
          throw err;
        });
      }
      await initPromise;
    },

    queryOne: async <T>(sql: string, params: unknown[] = []): Promise<T | undefined> => {
      const row = getSqlite()
        .prepare(sql)
        .get(...(params as import('node:sqlite').SQLInputValue[]));
      return row as unknown as T | undefined;
    },

    queryAll: async <T>(sql: string, params: unknown[] = []): Promise<T[]> => {
      const rows = getSqlite()
        .prepare(sql)
        .all(...(params as import('node:sqlite').SQLInputValue[]));
      return rows as unknown as T[];
    },

    execute: async (sql: string, params: unknown[] = []): Promise<{ changes: number }> => {
      const res = getSqlite()
        .prepare(sql)
        .run(...(params as import('node:sqlite').SQLInputValue[]));
      return { changes: Number(res.changes ?? 0) };
    },

    close: async () => {
      if (sqliteInstance) {
        sqliteInstance.close();
        sqliteInstance = null;
      }
    },
  };

  return db;
}

export function createDatabase(customSqlitePath?: string): AppDatabase {
  if (customSqlitePath) {
    return createSqliteDatabase(customSqlitePath);
  }
  const pgUrl = resolvePostgresUrl();
  if (pgUrl) {
    return createPostgresDatabase(pgUrl);
  }
  return createSqliteDatabase();
}

let singletonDb: AppDatabase | null = null;

export function getDb(): AppDatabase {
  if (!singletonDb) {
    singletonDb = createDatabase();
  }
  return singletonDb;
}
