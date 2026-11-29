# Security Specification: e-Rapot Madrasah Diniyyah Attahiyyah

## 1. Data Invariants
1. **Verified Identity Only**: Every authenticated read/write requires `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Strict Role Separation**:
   - **Admin**: Bootstrapped via verified email `harariabdullah@gmail.com` or document existence in `/admins/{request.auth.uid}`. Has full CRUD across all collections.
   - **Wali Kelas (Mudarris Khususi)**: Scoped strictly to their assigned class (`kelasId`) via denormalized `waliEmail` matching `request.auth.token.email.lower()`. Cannot read, list, create, update, or delete santri or kelas belonging to other Wali Kelas.
3. **Referential Integrity**: Creating a `santri` requires `exists(/databases/$(database)/documents/kelas/$(incoming().kelasId))` and for non-admins requires that the parent `kelas` document's `waliEmail` matches `request.auth.token.email.lower()`.
4. **Immutability & Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on every write.
5. **PII Isolation**: `/waliKelas` and `/santri` contain PII (`email`, `noHp`, `nik`, `alamat`). Blanket `isSignedIn()` reads and unguarded `list` queries are strictly forbidden.
6. **Size & Schema Guarding**: Every string field enforces `.size()` limits synchronized verbatim with `firebase-blueprint.json`. Document IDs match `^[a-zA-Z0-9_\-]+$` with max length 128. Shadow keys are blocked via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unverified Email Spoofing**: Auth token has `email: "harariabdullah@gmail.com"` with `email_verified: false` attempting to read `/santri`.
2. **Cross-Class Santri Read**: Wali Kelas A (`wali_a@example.com`) attempting `get` or `list` on a santri with `waliEmail: "wali_b@example.com"`.
3. **Orphaned Santri Create**: Creating a santri referencing nonexistent `kelasId: "nonexistent_kelas_999"`.
4. **Class Hijack on Santri Create**: Wali Kelas A creating a santri with `kelasId: "c1"` where `kelas/c1` belongs to Wali Kelas B.
5. **Shadow Key Injection**: Wali Kelas A updating a santri with an extra ghost key `{ isAdmin: true, updatedAt: serverTimestamp() }`.
6. **Immutable Field Tampering**: Wali Kelas A attempting to overwrite `createdAt` or reassign `kelasId` / `waliEmail` on an existing santri.
7. **PII Blanket Read on Wali Kelas**: Wali Kelas A attempting `get` on Wali Kelas B's `/waliKelas/{waliB}` document.
8. **Privilege Escalation on Wali Kelas Self-Update**: Wali Kelas A attempting to change `status: "Aktif"` or `kelasId: "c2"` on their own `/waliKelas` doc instead of only `ttdUrl` + `updatedAt`.
9. **Client Timestamp Forgery**: Creating a `mapel` or `santri` with a backdated client timestamp instead of `request.time`.
10. **ID Poisoning Attack**: Writing a document at `/santri/bad..id$with%20spaces` or an ID exceeding 128 characters.
11. **Value Poisoning / Denial of Wallet**: Updating `catatan` with a 5,000-character string (exceeds `maxLength: 1000`) or setting `absensi.sakit` to `-5` or `"string"`.
12. **Unauthorized Madrasah Settings Mutation**: Non-admin Wali Kelas attempting to update `/madrasah/profile` or delete a `/mapel` document.
