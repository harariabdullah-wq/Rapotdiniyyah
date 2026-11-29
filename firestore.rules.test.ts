/**
 * Security Rules Specification & Adversarial Test Suite
 * Verifies the "Dirty Dozen" attack payloads against firestore.rules.
 * Run against Firebase Emulator Suite with @firebase/rules-unit-testing when testing locally.
 */
export interface AdversarialTestCase {
  id: number;
  name: string;
  actor: { uid: string; email: string; email_verified: boolean } | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const dirtyDozenSecurityTests: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unverified Email Spoofing',
    actor: { uid: 'spoof-1', email: 'harariabdullah@gmail.com', email_verified: false },
    operation: 'list',
    path: '/santri',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerified() requires request.auth.token.email_verified == true'
  },
  {
    id: 2,
    name: 'Cross-Class Santri Read',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'get',
    path: '/santri/s_kelas_b',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().waliEmail == userEmail() fails for another class'
  },
  {
    id: 3,
    name: 'Orphaned Santri Create',
    actor: { uid: 'admin-1', email: 'harariabdullah@gmail.com', email_verified: true },
    operation: 'create',
    path: '/santri/s_orphan',
    payload: { kelasId: 'nonexistent_class_999', nis: '999', nama: 'ORPHAN' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'exists(/databases/$(database)/documents/kelas/$(incoming().kelasId))'
  },
  {
    id: 4,
    name: 'Class Hijack on Santri Create',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'create',
    path: '/santri/s_hijack',
    payload: { kelasId: 'c_kelas_b', waliEmail: 'walia@example.com' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'get(/kelas/$(incoming().kelasId)).data.waliEmail == userEmail()'
  },
  {
    id: 5,
    name: 'Shadow Key Injection on Update',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'update',
    path: '/santri/s1',
    payload: { isAdmin: true, catatan: 'hack' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidSantri(incoming()) hasOnly(...) rejects ghost keys'
  },
  {
    id: 6,
    name: 'Immutable Field Tampering (kelasId / createdAt)',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'update',
    path: '/santri/s1',
    payload: { kelasId: 'c2', waliEmail: 'walib@example.com' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().kelasId == existing().kelasId && affectedKeys().hasOnly(...)'
  },
  {
    id: 7,
    name: 'PII Blanket Read on Wali Kelas',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'get',
    path: '/waliKelas/w_other',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().email == userEmail() isolates Wali Kelas PII'
  },
  {
    id: 8,
    name: 'Privilege Escalation on Wali Self-Update',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'update',
    path: '/waliKelas/w_self',
    payload: { status: 'Aktif', kelasId: 'c2' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "affectedKeys().hasOnly(['ttdUrl', 'updatedAt']) for non-admin Wali Kelas"
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    actor: { uid: 'admin-1', email: 'harariabdullah@gmail.com', email_verified: true },
    operation: 'create',
    path: '/mapel/m_fake_ts',
    payload: { createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time && incoming().updatedAt == request.time'
  },
  {
    id: 10,
    name: 'ID Poisoning Attack',
    actor: { uid: 'admin-1', email: 'harariabdullah@gmail.com', email_verified: true },
    operation: 'create',
    path: '/santri/bad$id..spaces',
    payload: { nis: '123', nama: 'BAD' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(santriId) requires '^[a-zA-Z0-9_\\-]+$' and size <= 128"
  },
  {
    id: 11,
    name: 'Value Poisoning / Denial of Wallet',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'update',
    path: '/santri/s1',
    payload: { catatan: 'A'.repeat(2500), absensi: { sakit: -5, izin: 0, alpa: 0 } },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.catatan.size() <= 1000 && isValidAbsensi checks >= 0'
  },
  {
    id: 12,
    name: 'Unauthorized Madrasah Settings Mutation',
    actor: { uid: 'wali-a', email: 'walia@example.com', email_verified: true },
    operation: 'update',
    path: '/madrasah/profile',
    payload: { nama: 'HACKED' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() required on /madrasah/profile update'
  }
];
