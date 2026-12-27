import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import {
  type AppDatabase,
  type DbUserRow,
  generateId,
  sha256Hex,
} from './db.ts';

export const SESSION_COOKIE_NAME = 'lentera_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailHash: string;
  nip: string | null;
  fullName: string;
  unitKerja: string;
  notes: string;
  role: 'admin' | 'user';
  status: 'active' | 'revoked';
  isSuperAdmin: boolean;
  sessionId: string;
}

export interface AuthedRequest extends Request {
  authUser?: AuthenticatedUser;
}

interface JwtPayload {
  sub: string;
  sid: string;
  role: 'admin' | 'user';
  iat: number;
  exp: number;
}

export function asyncHandler(
  fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void fn(req as AuthedRequest, res, next).catch(next);
  };
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signJwt(payload: JwtPayload, secret: string): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = base64UrlEncode(crypto.createHmac('sha256', secret).update(data).digest());
  return `${data}.${sig}`;
}

export function verifyJwt(token: string, secret: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  if (!header || !body || !sig) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest(),
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as Partial<JwtPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.sid !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() >= parsed.exp * 1000) return null;
    return parsed as JwtPayload;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function extractSessionToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function shouldUseSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  return process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
}

export function setSessionCookie(res: Response, token: string, maxAgeMs = SESSION_TTL_MS): void {
  const maxAgeSec = Math.floor(maxAgeMs / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (shouldUseSecureCookie()) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: Response): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (shouldUseSecureCookie()) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function createUserSession(
  db: AppDatabase,
  user: DbUserRow,
): Promise<{ token: string; sessionId: string; expiresAtMs: number }> {
  const sessionId = generateId('ses');
  const nowMs = Date.now();
  const expiresAtMs = nowMs + SESSION_TTL_MS;
  const token = signJwt(
    {
      sub: user.id,
      sid: sessionId,
      role: user.role,
      iat: Math.floor(nowMs / 1000),
      exp: Math.floor(expiresAtMs / 1000),
    },
    db.jwtSecret,
  );
  const tokenHash = sha256Hex(token);

  await db.execute(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at_ms, created_at_ms)
     VALUES (?, ?, ?, ?, ?)`,
    [sessionId, user.id, tokenHash, expiresAtMs, nowMs],
  );

  return { token, sessionId, expiresAtMs };
}

export async function revokeSessionById(db: AppDatabase, sessionId: string): Promise<void> {
  await db.execute('DELETE FROM sessions WHERE id = ?', [sessionId]);
}

export async function revokeAllUserSessions(db: AppDatabase, userId: string): Promise<void> {
  await db.execute('DELETE FROM sessions WHERE user_id = ?', [userId]);
}

export async function resolveAuthUser(
  req: Request,
  db: AppDatabase,
): Promise<AuthenticatedUser | null> {
  const token = extractSessionToken(req);
  if (!token) return null;

  const payload = verifyJwt(token, db.jwtSecret);
  if (!payload) return null;

  const tokenHash = sha256Hex(token);
  const sessionRow = await db.queryOne<{
    id: string;
    user_id: string;
    expires_at_ms: number | string;
  }>('SELECT id, user_id, expires_at_ms FROM sessions WHERE id = ? AND token_hash = ?', [
    payload.sid,
    tokenHash,
  ]);

  if (
    !sessionRow ||
    Number(sessionRow.expires_at_ms) < Date.now() ||
    sessionRow.user_id !== payload.sub
  ) {
    return null;
  }

  const userRow = await db.queryOne<DbUserRow>('SELECT * FROM users WHERE id = ?', [
    sessionRow.user_id,
  ]);

  if (!userRow) return null;

  return {
    uid: userRow.id,
    email: userRow.email,
    emailHash: userRow.email_hash,
    nip: userRow.nip,
    fullName: userRow.full_name,
    unitKerja: userRow.unit_kerja,
    notes: userRow.notes,
    role: userRow.is_super_admin ? 'admin' : userRow.role,
    status: userRow.is_super_admin ? 'active' : userRow.status,
    isSuperAdmin: Boolean(userRow.is_super_admin),
    sessionId: sessionRow.id,
  };
}

export function requireAuth(db: AppDatabase): RequestHandler {
  return asyncHandler(async (req, res, next) => {
    const authUser = await resolveAuthUser(req, db);
    if (!authUser) {
      res.status(401).json({
        error: 'Sesi masuk tidak ditemukan atau telah kedaluwarsa. Silakan masuk kembali.',
      });
      return;
    }
    if (authUser.status !== 'active') {
      res.status(403).json({
        code: 'ACCOUNT_REVOKED',
        error: 'Akses akun Anda sedang dinonaktifkan oleh Administrator.',
      });
      return;
    }
    req.authUser = authUser;
    next();
  });
}

export function requireAdmin(db: AppDatabase): RequestHandler {
  return asyncHandler(async (req, res, next) => {
    const authUser = await resolveAuthUser(req, db);
    if (!authUser) {
      res.status(401).json({
        error: 'Sesi masuk tidak ditemukan atau telah kedaluwarsa. Silakan masuk kembali.',
      });
      return;
    }
    if (authUser.status !== 'active' || authUser.role !== 'admin') {
      res.status(403).json({
        error: 'Akses ditolak. Fitur ini hanya tersedia bagi Administrator aktif.',
      });
      return;
    }
    req.authUser = authUser;
    next();
  });
}

export function normalizeNip(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/[\s.-]+/g, '').trim();
  if (!digits) return null;
  if (!/^\d{8,24}$/.test(digits)) {
    throw new Error('NIP harus berupa 8 hingga 24 digit angka (standar NIP ASN 18 digit).');
  }
  return digits;
}

export function validatePasswordStrength(password: unknown): string {
  if (typeof password !== 'string') {
    throw new Error('Kata sandi wajib diisi.');
  }
  if (password.length < 8) {
    throw new Error('Kata sandi minimal terdiri dari 8 karakter.');
  }
  if (password.length > 128) {
    throw new Error('Kata sandi maksimal 128 karakter.');
  }
  return password;
}

const authRateMap = new Map<string, number[]>();
const AUTH_WINDOW_MS = 5 * 60_000;
const AUTH_MAX_ATTEMPTS = 25;

export function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  if (authRateMap.size > 500) {
    for (const [k, ts] of authRateMap.entries()) {
      const valid = ts.filter((t) => now - t < AUTH_WINDOW_MS);
      if (valid.length === 0) authRateMap.delete(k);
      else authRateMap.set(k, valid);
    }
  }
  const prev = authRateMap.get(ip) ?? [];
  const recent = prev.filter((t) => now - t < AUTH_WINDOW_MS);
  if (recent.length >= AUTH_MAX_ATTEMPTS) {
    authRateMap.set(ip, recent);
    return false;
  }
  recent.push(now);
  authRateMap.set(ip, recent);
  return true;
}

export function toPublicUserPayload(row: DbUserRow) {
  return {
    uid: row.id,
    email: row.email,
    emailHash: row.email_hash,
    nip: row.nip,
    fullName: row.full_name,
    unitKerja: row.unit_kerja,
    notes: row.notes,
    role: row.is_super_admin ? ('admin' as const) : row.role,
    status: row.is_super_admin ? ('active' as const) : row.status,
    isSuperAdmin: Boolean(row.is_super_admin),
    hasPassword: Boolean(row.password_hash),
    addedByUid: row.added_by_uid,
    addedByEmail: row.added_by_email,
    createdAtMs: Number(row.created_at_ms),
    updatedAtMs: Number(row.updated_at_ms),
  };
}
