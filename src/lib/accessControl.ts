export const SUPER_ADMIN_EMAIL = 'agunggem64@gmail.com';
export const MAX_BATCH_REGISTER_COUNT = 20;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return normalizeEmail(email) === SUPER_ADMIN_EMAIL;
}

export function isValidEmailFormat(raw: string): boolean {
  const email = normalizeEmail(raw);
  if (email.length < 5 || email.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Computes lowercase 64-character SHA-256 hex digest matching Firestore Rules:
 * hashing.sha256(email.lower().toUtf8()).toHexString().lower()
 */
export async function hashEmailSha256(rawEmail: string): Promise<string> {
  const normalized = normalizeEmail(rawEmail);
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface ParsedBatchEntry {
  email: string;
  fullName: string;
  unitKerja: string;
  notes: string;
}

export interface BatchParseResult {
  validEntries: ParsedBatchEntry[];
  invalidLines: { lineNumber: number; raw: string; reason: string }[];
  truncatedCount: number;
}

/**
 * Parses multi-line batch registration text.
 * Supported formats per line (comma, semicolon, or tab separated):
 *   email@instansi.go.id, Nama Lengkap Pegawai, Unit Kerja
 *   email@instansi.go.id
 */
export function parseBatchUserLines(rawText: string): BatchParseResult {
  const lines = rawText.split(/\r?\n/);
  const seenEmails = new Set<string>();
  const validEntries: ParsedBatchEntry[] = [];
  const invalidLines: { lineNumber: number; raw: string; reason: string }[] = [];
  let truncatedCount = 0;

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;

    const parts = trimmed.split(/[,\t;]+/).map((p) => p.trim());
    const email = normalizeEmail(parts[0] || '');

    if (!isValidEmailFormat(email)) {
      invalidLines.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: 'Format email tidak valid',
      });
      return;
    }

    if (seenEmails.has(email)) {
      invalidLines.push({
        lineNumber: idx + 1,
        raw: trimmed,
        reason: 'Email duplikat dalam daftar',
      });
      return;
    }
    seenEmails.add(email);

    if (validEntries.length >= MAX_BATCH_REGISTER_COUNT) {
      truncatedCount += 1;
      return;
    }

    const fallbackName = email.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'Pengguna ASN';
    const fullName = (parts[1] || fallbackName).slice(0, 120);
    const unitKerja = (parts[2] || '').slice(0, 160);
    const notes = (parts[3] || '').slice(0, 240);

    validEntries.push({
      email,
      fullName,
      unitKerja,
      notes,
    });
  });

  return {
    validEntries,
    invalidLines,
    truncatedCount,
  };
}
