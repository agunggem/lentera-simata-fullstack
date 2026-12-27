import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_BATCH_REGISTER_COUNT,
  hashEmailSha256,
  isSuperAdminEmail,
  isValidEmailFormat,
  normalizeEmail,
  parseBatchUserLines,
} from './accessControl';

test('normalizeEmail, isSuperAdminEmail, and isValidEmailFormat validate properly', () => {
  assert.equal(normalizeEmail('  AgungGem64@Gmail.COM  '), 'agunggem64@gmail.com');
  assert.equal(isSuperAdminEmail('AGUNGGEM64@gmail.com'), true);
  assert.equal(isSuperAdminEmail('other@gmail.com'), false);
  assert.equal(isValidEmailFormat('asn.muda@bkn.go.id'), true);
  assert.equal(isValidEmailFormat('bukan-email'), false);
  assert.equal(isValidEmailFormat('a@b'), false);
});

test('hashEmailSha256 produces deterministic 64-char lowercase hex hash regardless of casing', async () => {
  const h1 = await hashEmailSha256('AgungGem64@Gmail.com ');
  const h2 = await hashEmailSha256('agunggem64@gmail.com');
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  assert.match(h1, /^[a-f0-9]{64}$/);
});

test('parseBatchUserLines parses valid rows, flags duplicates/invalids, and caps at 20 rows', () => {
  const sample = [
    '# komentar diabaikan',
    'budi@instansi.go.id, Budi Santoso, Biro SDM',
    'siti@gmail.com; Siti Rahayu; BKD Provinsi; Angkatan 2026',
    'budi@instansi.go.id, Duplikat',
    'tidak-valid, Tanpa Email',
    'rina.asn@kemenpan.go.id',
  ].join('\n');

  const parsed = parseBatchUserLines(sample);
  assert.equal(parsed.validEntries.length, 3);
  assert.equal(parsed.validEntries[0].fullName, 'Budi Santoso');
  assert.equal(parsed.validEntries[0].unitKerja, 'Biro SDM');
  assert.equal(parsed.validEntries[1].notes, 'Angkatan 2026');
  assert.equal(parsed.validEntries[2].fullName, 'rina asn');
  assert.equal(parsed.invalidLines.length, 2);
  assert.equal(parsed.truncatedCount, 0);

  const manyLines = Array.from({ length: 25 }, (_, i) => `user${i}@instansi.go.id, User ${i}`).join(
    '\n',
  );
  const capped = parseBatchUserLines(manyLines);
  assert.equal(capped.validEntries.length, MAX_BATCH_REGISTER_COUNT);
  assert.equal(capped.truncatedCount, 5);
});
