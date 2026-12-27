# Security Specification — Lentera SIMATA Firestore Rules (Admin Allowlist RBAC)

## 1. Data Invariants
1. **Admin-Controlled Allowlist Gate (`/authorizedUsers/{emailHash}`)**: Only verified Google users (`email_verified == true`) whose lowercase email SHA-256 hash exists in `/authorizedUsers/{emailHash}` with `status == 'active'`, OR the bootstrapped Super Admin (`agunggem64@gmail.com` with `email_verified == true`), are permitted to access user data or simulations.
2. **PII Isolation on Allowlist**: Regular signed-in users may ONLY `get` their own `/authorizedUsers/{myEmailHash()}` document to check authorization status. They can NEVER `get` another user's record, `list` the collection, or write to `/authorizedUsers`.
3. **Admin-Only Management & Super Admin Protection**: Only verified active Admins (`isAdmin()`) can `list`, `create`, `update`, or `delete` `/authorizedUsers/{emailHash}`. The bootstrapped Super Admin (`agunggem64@gmail.com`) can never be revoked, demoted to `user`, or deleted by any admin.
4. **Hash-Email Cryptographic Binding**: Every `/authorizedUsers/{emailHash}` write MUST prove `data.emailHash == emailHash && emailHash == hashing.sha256(data.email.lower().toUtf8()).toHexString().lower()`, preventing hash-poisoning or fake allowlist entries.
5. **Instant Synchronous Revocation**: Every read/write under `/users/{userId}` and `/users/{userId}/simulations/{simId}` requires `isAuthorizedUser()` (verifying active allowlist status) AND `request.auth.uid == userId`. Revoking a user in `/authorizedUsers` immediately terminates all their Firestore access.
6. **Parent Binding, Bounds & Immutability**: Simulation docs require parent `/users/{userId}` to exist, enforce `ownerUid == request.auth.uid && ownerUid == userId`, validate all string sizes, numeric bounds, enums, array sizes, immutable fields (`ownerUid`, `email`, `emailHash`, `createdAt`, `addedByUid`, `addedByEmail`), and strict server timestamps (`request.time`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **DD-01 Unauthenticated Read**: Unauthenticated client reading `/authorizedUsers/{hash}` or `/users/u1/simulations/s1`.
2. **DD-02 Unregistered User Profile Creation**: Verified Google user not in `/authorizedUsers` attempting to create `/users/{uid}`.
3. **DD-03 Revoked User Simulation Access**: User whose `/authorizedUsers/{hash}.status == 'revoked'` attempting `get`, `list`, `create`, `update`, or `delete` on their own simulations.
4. **DD-04 Unverified Admin Email Spoof**: Token claiming `email: 'agunggem64@gmail.com'` with `email_verified: false` attempting `list` on `/authorizedUsers`.
5. **DD-05 Self-Elevation to Admin**: Regular active user attempting `update` on their own `/authorizedUsers/{myHash}` to set `role: 'admin'`.
6. **DD-06 Cross-User Allowlist PII Scraping**: Regular active user attempting `get` on another user's `/authorizedUsers/{otherHash}` or `list` on `/authorizedUsers`.
7. **DD-07 Hash/Email Mismatch Poisoning**: Admin attempting to create `/authorizedUsers/{hashA}` with an `email` whose SHA-256 does not equal `hashA`.
8. **DD-08 Secondary Admin Revoking/Deleting Super Admin**: Secondary admin attempting to revoke, demote, or delete `agunggem64@gmail.com`.
9. **DD-09 Identity Spoofing & Orphaned Write**: Authorized user `u1` attempting to write `/users/u1/simulations/s1` with `ownerUid: 'u2'` or before parent `/users/u1` exists.
10. **DD-10 Shadow Ghost Field Injection**: Injecting an unlisted field (e.g., `ghostFlag: true`) during create or update on `/authorizedUsers` or `/simulations`.
11. **DD-11 Immutable Field Tampering & Client Timestamp Forgery**: Mutating `createdAt`, `email`, `ownerUid`, or supplying non-server timestamps (`createdAt != request.time`).
12. **DD-12 ID Poisoning, Out-of-Range Values & Checklist Bypass**: Using malformed IDs (`bad$id..space`), `boxNumber: 99`, `confidenceScore: 150`, oversized strings, or unknown `myAsnChecklist` values.
