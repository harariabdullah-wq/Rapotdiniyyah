import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Absensi,
  Kelas,
  Kepribadian,
  MadrasahProfile,
  Mapel,
  Santri,
  WaliKelas,
} from '../types';
import { SCHEMA_LIMITS } from '../types';
import type { ParsedSantriRow } from '../utils/csv';
import { clampNonNegativeInt, clampScore, generateSafeDocId, sanitizeText } from '../utils/rapot';

export const DEFAULT_MADRASAH: MadrasahProfile = {
  nama: 'MADRASAH DINIYYAH ATTAHIYYAH',
  alamat: 'Jl. Kh Ahmad Dahlan Cantiga Rt 05 Rw 06 Kel.Petir Kec.Cipondoh Kota Tangerang',
  kepala: 'بيان فزاني المجاني',
  kepalaIndo: 'Bayan Fazzani Al-Majani',
  tahunAjaran: '2025/2026',
  semester: '1 (Ganjil)',
  tglRapot: '13 Desember 2025',
  tglRapotArab: '١٣ ديسمبر ٢٠٢٥',
  logoUrl: '',
  ttdKepalaUrl: '',
  kopBaris1: 'تربية المعلمين والمعلمات الاسلامية معهد التحية الاسلامية',
  kopBaris2: 'المدرسة الدينية التحية',
  judulRapot: 'كشف الدرجات',
};

const SEED_MAPEL: Omit<Mapel, 'schoolId'>[] = [
  { id: 'm1', kategori: 'A', nama: 'Tauhid', namaArab: 'التوحيد', urutan: 1 },
  { id: 'm2', kategori: 'A', nama: 'Fiqih', namaArab: 'الفقه', urutan: 2 },
  { id: 'm3', kategori: 'A', nama: 'Akhlaq', namaArab: 'الأخلاق', urutan: 3 },
  { id: 'm4', kategori: 'A', nama: 'Tajwid', namaArab: 'التجويد', urutan: 4 },
  { id: 'm5', kategori: 'A', nama: 'Hadits', namaArab: 'الحديث', urutan: 5 },
  { id: 'm6', kategori: 'A', nama: 'Tarikh', namaArab: 'التاريخ', urutan: 6 },
  { id: 'm7', kategori: 'B', nama: "Safinah / Al-Qira'ah", namaArab: 'السفينة / القراءة', urutan: 7 },
  { id: 'm8', kategori: 'C', nama: 'Hafalan Surat & Doa', namaArab: 'حفظ الصور والأدعية', urutan: 8 },
  { id: 'm9', kategori: 'D', nama: 'Halaqoh Quran', namaArab: 'حلقة القرآن', urutan: 9 },
  { id: 'm10', kategori: 'D', nama: 'Muhadoroh', namaArab: 'المحاضرة', urutan: 10 },
];

export async function seedInitialDataIfEmpty(): Promise<boolean> {
  const profileRef = doc(db, 'madrasah', 'profile');
  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      return false;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'madrasah/profile');
  }

  // Batch 1: Madrasah Profile, 10 Mapel, 1 Sample Kelas, 1 Sample Wali Kelas
  const batch1 = writeBatch(db);
  batch1.set(profileRef, {
    ...DEFAULT_MADRASAH,
    updatedAt: serverTimestamp(),
  });

  for (const m of SEED_MAPEL) {
    batch1.set(doc(db, 'mapel', m.id), {
      schoolId: 'attahiyyah',
      kategori: m.kategori,
      nama: m.nama,
      namaArab: m.namaArab,
      urutan: m.urutan,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch1.set(doc(db, 'kelas', 'c1'), {
    nama: 'Al-Awwal Al-Ula A',
    namaArab: 'الاول الاولى أ',
    waliKelas: 'Irza Syauqi, S.Pd',
    waliEmail: 'ustadz.irza@attahiyyah.sch.id',
    mapelIds: SEED_MAPEL.map((m) => m.id),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch1.set(doc(db, 'waliKelas', 'w1'), {
    nama: 'Irza Syauqi, S.Pd',
    email: 'ustadz.irza@attahiyyah.sch.id',
    kelasId: 'c1',
    noHp: '081234560001',
    status: 'Aktif',
    ttdUrl: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch1.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_batch_1');
  }

  // Batch 2: 2 Sample Santri (after kelas/c1 exists for referential integrity rule)
  const batch2 = writeBatch(db);
  batch2.set(doc(db, 'santri', 's1'), {
    nis: '202507001',
    nisn: '3123456789',
    nik: '3671012345670001',
    nama: 'ABDUL ROZAK',
    namaArab: 'عبد الرزاق',
    kelasId: 'c1',
    waliEmail: 'ustadz.irza@attahiyyah.sch.id',
    tmptLahir: 'Tangerang',
    tglLahir: '2012-05-12',
    jk: 'Laki-laki',
    anakKe: 2,
    tglDiterima: '2023-07-15',
    status: 'Aktif',
    alamat: 'Jl. Cantiga No. 12 Rt 05 Rw 06 Petir Cipondoh Tangerang',
    namaAyah: 'Ahmad Rozak',
    kerjaAyah: 'Wiraswasta',
    namaIbu: 'Siti Fatimah',
    kerjaIbu: 'Ibu Rumah Tangga',
    namaWali: '-',
    noHp: '081234567890',
    alamatOrtu: 'Jl. Cantiga No. 12 Rt 05 Rw 06 Petir Cipondoh Tangerang',
    foto: '',
    nilai: {
      m1: 85,
      m2: 70,
      m3: 90,
      m4: 85,
      m5: 80,
      m6: 92,
      m7: 80,
      m8: 80,
      m9: 70,
      m10: 70,
    },
    kepribadian: { kelakuan: 'A', kerajinan: 'A', kerapihan: 'A' },
    absensi: { sakit: 5, izin: 0, alpa: 0 },
    catatan:
      'Jaga niat, kuatkan tekad & perbanyak murojaah. Siapkan dirimu untuk mengikuti sidang munaqosyah.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch2.set(doc(db, 'santri', 's2'), {
    nis: '202507002',
    nisn: '3123456790',
    nik: '3671012345670002',
    nama: 'MUHAMMAD FARHAN',
    namaArab: 'محمد فرحان',
    kelasId: 'c1',
    waliEmail: 'ustadz.irza@attahiyyah.sch.id',
    tmptLahir: 'Jakarta',
    tglLahir: '2012-08-18',
    jk: 'Laki-laki',
    anakKe: 1,
    tglDiterima: '2023-07-15',
    status: 'Aktif',
    alamat: 'Jl. KH Ahmad Dahlan No. 45 Cipondoh Tangerang',
    namaAyah: 'Farhan Senior',
    kerjaAyah: 'Pegawai Swasta',
    namaIbu: 'Nur Hasanah',
    kerjaIbu: 'Guru',
    namaWali: '-',
    noHp: '081987654321',
    alamatOrtu: 'Jl. KH Ahmad Dahlan No. 45 Cipondoh Tangerang',
    foto: '',
    nilai: {
      m1: 90,
      m2: 88,
      m3: 95,
      m4: 90,
      m5: 85,
      m6: 90,
      m7: 85,
      m8: 90,
      m9: 85,
      m10: 85,
    },
    kepribadian: { kelakuan: 'A', kerajinan: 'A', kerapihan: 'A' },
    absensi: { sakit: 1, izin: 1, alpa: 0 },
    catatan: 'Pertahankan prestasi luar biasa ini, jadilah teladan bagi teman-temanmu.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch2.commit();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed_batch_2');
  }
}

// =============================================================================
// MADRASAH PROFILE
// =============================================================================
export async function saveMadrasahProfile(data: MadrasahProfile): Promise<void> {
  const path = 'madrasah/profile';
  try {
    await setDoc(doc(db, 'madrasah', 'profile'), {
      nama: sanitizeText(data.nama, SCHEMA_LIMITS.namaMadrasahMax) || DEFAULT_MADRASAH.nama,
      alamat: sanitizeText(data.alamat, SCHEMA_LIMITS.alamatMax) || DEFAULT_MADRASAH.alamat,
      kepala: sanitizeText(data.kepala, SCHEMA_LIMITS.namaMadrasahMax) || DEFAULT_MADRASAH.kepala,
      kepalaIndo:
        sanitizeText(data.kepalaIndo, SCHEMA_LIMITS.namaMadrasahMax) || DEFAULT_MADRASAH.kepalaIndo,
      tahunAjaran:
        sanitizeText(data.tahunAjaran, SCHEMA_LIMITS.tahunAjaranMax) || DEFAULT_MADRASAH.tahunAjaran,
      semester: sanitizeText(data.semester, SCHEMA_LIMITS.semesterMax) || DEFAULT_MADRASAH.semester,
      tglRapot: sanitizeText(data.tglRapot, SCHEMA_LIMITS.tglRapotMax) || DEFAULT_MADRASAH.tglRapot,
      tglRapotArab:
        sanitizeText(data.tglRapotArab, SCHEMA_LIMITS.tglRapotMax) || DEFAULT_MADRASAH.tglRapotArab,
      logoUrl: (data.logoUrl || '').slice(0, SCHEMA_LIMITS.imageDataUrlMax),
      ttdKepalaUrl: (data.ttdKepalaUrl || '').slice(0, SCHEMA_LIMITS.imageDataUrlMax),
      kopBaris1:
        sanitizeText(data.kopBaris1, SCHEMA_LIMITS.kopBarisMax) || DEFAULT_MADRASAH.kopBaris1,
      kopBaris2:
        sanitizeText(data.kopBaris2, SCHEMA_LIMITS.kopBarisMax) || DEFAULT_MADRASAH.kopBaris2,
      judulRapot:
        sanitizeText(data.judulRapot, SCHEMA_LIMITS.judulRapotMax) || DEFAULT_MADRASAH.judulRapot,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// =============================================================================
// MAPEL CRUD
// =============================================================================
export async function createMapel(data: Omit<Mapel, 'id' | 'schoolId'>): Promise<string> {
  const id = generateSafeDocId('m');
  const path = `mapel/${id}`;
  try {
    await setDoc(doc(db, 'mapel', id), {
      schoolId: 'attahiyyah',
      kategori: data.kategori,
      nama: sanitizeText(data.nama, SCHEMA_LIMITS.namaMax),
      namaArab: sanitizeText(data.namaArab, SCHEMA_LIMITS.namaMax),
      urutan: Math.max(1, Math.min(999, Math.round(Number(data.urutan) || 1))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMapel(
  id: string,
  data: Pick<Mapel, 'kategori' | 'nama' | 'namaArab' | 'urutan'>
): Promise<void> {
  const path = `mapel/${id}`;
  try {
    await updateDoc(doc(db, 'mapel', id), {
      kategori: data.kategori,
      nama: sanitizeText(data.nama, SCHEMA_LIMITS.namaMax),
      namaArab: sanitizeText(data.namaArab, SCHEMA_LIMITS.namaMax),
      urutan: Math.max(1, Math.min(999, Math.round(Number(data.urutan) || 1))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

function sanitizeMapelIds(mapelIds?: string[]): string[] {
  if (!Array.isArray(mapelIds)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const rawId of mapelIds) {
    const id = sanitizeText(rawId, 128);
    if (id && !seen.has(id)) {
      seen.add(id);
      clean.push(id);
      if (clean.length >= 60) break;
    }
  }
  return clean;
}

export async function deleteMapel(id: string, allKelas?: Kelas[]): Promise<void> {
  const path = `mapel/${id}`;
  try {
    if (allKelas && allKelas.length > 0) {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'mapel', id));
      for (const k of allKelas) {
        if (Array.isArray(k.mapelIds) && k.mapelIds.includes(id)) {
          batch.update(doc(db, 'kelas', k.id), {
            mapelIds: k.mapelIds.filter((mid) => mid !== id),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } else {
      await deleteDoc(doc(db, 'mapel', id));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function assignMapelToClasses(
  mapelId: string,
  targetKelasIds: string[],
  allKelas: Kelas[],
  allMapel: Mapel[]
): Promise<void> {
  if (allKelas.length === 0) return;
  const targetSet = new Set(targetKelasIds);
  const existingMapelIds = allMapel.map((m) => m.id);
  const batch = writeBatch(db);
  let hasChanges = false;

  for (const k of allKelas) {
    const baseIds = Array.isArray(k.mapelIds) ? k.mapelIds : existingMapelIds;
    const shouldHave = targetSet.has(k.id);
    const currentlyHas = baseIds.includes(mapelId);

    if (shouldHave !== currentlyHas || !Array.isArray(k.mapelIds)) {
      const nextIds = shouldHave
        ? sanitizeMapelIds([...baseIds, mapelId])
        : sanitizeMapelIds(baseIds.filter((id) => id !== mapelId));
      batch.update(doc(db, 'kelas', k.id), {
        mapelIds: nextIds,
        updatedAt: serverTimestamp(),
      });
      hasChanges = true;
    }
  }

  if (!hasChanges) return;
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `kelas_assign_mapel_${mapelId}`);
  }
}

// =============================================================================
// KELAS CRUD (WITH ATOMIC WALI EMAIL SYNC TO SANTRI)
// =============================================================================
export async function createKelas(data: Omit<Kelas, 'id'>): Promise<string> {
  const id = generateSafeDocId('c');
  const path = `kelas/${id}`;
  try {
    await setDoc(doc(db, 'kelas', id), {
      nama: sanitizeText(data.nama, SCHEMA_LIMITS.namaMax),
      namaArab: sanitizeText(data.namaArab, SCHEMA_LIMITS.namaMax),
      waliKelas: sanitizeText(data.waliKelas, SCHEMA_LIMITS.namaMax),
      waliEmail: sanitizeText(data.waliEmail, SCHEMA_LIMITS.emailMax).toLowerCase(),
      mapelIds: sanitizeMapelIds(data.mapelIds),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateKelasMapelIds(kelasId: string, mapelIds: string[]): Promise<void> {
  const path = `kelas/${kelasId}`;
  try {
    await updateDoc(doc(db, 'kelas', kelasId), {
      mapelIds: sanitizeMapelIds(mapelIds),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateKelasWithSync(
  id: string,
  data: Omit<Kelas, 'id'>,
  allSantri: Santri[]
): Promise<void> {
  const normalizedEmail = sanitizeText(data.waliEmail, SCHEMA_LIMITS.emailMax).toLowerCase();
  const batch = writeBatch(db);
  const updatePayload: Record<string, unknown> = {
    nama: sanitizeText(data.nama, SCHEMA_LIMITS.namaMax),
    namaArab: sanitizeText(data.namaArab, SCHEMA_LIMITS.namaMax),
    waliKelas: sanitizeText(data.waliKelas, SCHEMA_LIMITS.namaMax),
    waliEmail: normalizedEmail,
    updatedAt: serverTimestamp(),
  };
  if (Array.isArray(data.mapelIds)) {
    updatePayload.mapelIds = sanitizeMapelIds(data.mapelIds);
  }
  batch.update(doc(db, 'kelas', id), updatePayload);

  // Keep denormalized waliEmail synced on all santri in this class
  for (const s of allSantri) {
    if (s.kelasId === id && s.waliEmail !== normalizedEmail) {
      batch.update(doc(db, 'santri', s.id), {
        waliEmail: normalizedEmail,
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `kelas/${id}`);
  }
}

export async function deleteKelas(id: string): Promise<void> {
  const path = `kelas/${id}`;
  try {
    await deleteDoc(doc(db, 'kelas', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// =============================================================================
// WALI KELAS CRUD (WITH ATOMIC SYNC TO KELAS & SANTRI)
// =============================================================================
export async function saveWaliKelasWithSync(
  editId: string | null,
  data: Omit<WaliKelas, 'id'>,
  oldWali: WaliKelas | null,
  allKelas: Kelas[],
  allSantri: Santri[]
): Promise<string> {
  const id = editId || generateSafeDocId('w');
  const normalizedEmail = sanitizeText(data.email, SCHEMA_LIMITS.emailMax).toLowerCase();
  const cleanNama = sanitizeText(data.nama, SCHEMA_LIMITS.namaMax);
  const cleanKelasId = sanitizeText(data.kelasId, 128);
  const effectiveEmailForAccess = data.status === 'Aktif' ? normalizedEmail : '';

  const batch = writeBatch(db);
  const waliRef = doc(db, 'waliKelas', id);

  if (editId) {
    batch.update(waliRef, {
      nama: cleanNama,
      email: normalizedEmail,
      kelasId: cleanKelasId,
      noHp: sanitizeText(data.noHp, SCHEMA_LIMITS.noHpMax),
      status: data.status,
      ttdUrl: (data.ttdUrl || '').slice(0, SCHEMA_LIMITS.imageDataUrlMax),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(waliRef, {
      nama: cleanNama,
      email: normalizedEmail,
      kelasId: cleanKelasId,
      noHp: sanitizeText(data.noHp, SCHEMA_LIMITS.noHpMax),
      status: data.status,
      ttdUrl: (data.ttdUrl || '').slice(0, SCHEMA_LIMITS.imageDataUrlMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // If Wali previously owned a different class, clear that old class's waliEmail
  if (oldWali && oldWali.kelasId && oldWali.kelasId !== cleanKelasId) {
    const oldClass = allKelas.find((k) => k.id === oldWali.kelasId);
    if (oldClass && oldClass.waliEmail === oldWali.email) {
      batch.update(doc(db, 'kelas', oldClass.id), {
        waliEmail: '',
        updatedAt: serverTimestamp(),
      });
      for (const s of allSantri) {
        if (s.kelasId === oldClass.id) {
          batch.update(doc(db, 'santri', s.id), {
            waliEmail: '',
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  }

  // Sync newly assigned class and its santri
  if (cleanKelasId) {
    const targetClass = allKelas.find((k) => k.id === cleanKelasId);
    if (targetClass) {
      batch.update(doc(db, 'kelas', targetClass.id), {
        waliKelas: cleanNama,
        waliEmail: effectiveEmailForAccess,
        updatedAt: serverTimestamp(),
      });
      for (const s of allSantri) {
        if (s.kelasId === targetClass.id) {
          batch.update(doc(db, 'santri', s.id), {
            waliEmail: effectiveEmailForAccess,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  }

  try {
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, editId ? OperationType.UPDATE : OperationType.CREATE, `waliKelas/${id}`);
  }
}

export async function updateWaliTtd(waliId: string, ttdUrl: string): Promise<void> {
  const path = `waliKelas/${waliId}`;
  try {
    await updateDoc(doc(db, 'waliKelas', waliId), {
      ttdUrl: ttdUrl.slice(0, SCHEMA_LIMITS.imageDataUrlMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteWaliKelasWithSync(
  wali: WaliKelas,
  allKelas: Kelas[],
  allSantri: Santri[]
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'waliKelas', wali.id));

  if (wali.kelasId) {
    const assignedClass = allKelas.find((k) => k.id === wali.kelasId);
    if (assignedClass && assignedClass.waliEmail === wali.email) {
      batch.update(doc(db, 'kelas', assignedClass.id), {
        waliEmail: '',
        updatedAt: serverTimestamp(),
      });
      for (const s of allSantri) {
        if (s.kelasId === assignedClass.id) {
          batch.update(doc(db, 'santri', s.id), {
            waliEmail: '',
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `waliKelas/${wali.id}`);
  }
}

// =============================================================================
// SANTRI CRUD & BATCH CSV IMPORT
// =============================================================================
export async function createSantri(params: {
  nis: string;
  nama: string;
  namaArab?: string;
  jk: Santri['jk'];
  kelasId: string;
  waliEmail: string;
  mapelList: Mapel[];
}): Promise<string> {
  const id = generateSafeDocId('s');
  const path = `santri/${id}`;
  const defaultNilai: Record<string, number> = {};
  for (const m of params.mapelList) {
    defaultNilai[m.id] = 0;
  }

  try {
    await setDoc(doc(db, 'santri', id), {
      nis: sanitizeText(params.nis, SCHEMA_LIMITS.nisMax),
      nisn: '',
      nik: '',
      nama: sanitizeText(params.nama, SCHEMA_LIMITS.namaMax).toUpperCase(),
      namaArab: sanitizeText(params.namaArab, SCHEMA_LIMITS.namaMax),
      kelasId: params.kelasId,
      waliEmail: sanitizeText(params.waliEmail, SCHEMA_LIMITS.emailMax).toLowerCase(),
      tmptLahir: '',
      tglLahir: '',
      jk: params.jk,
      anakKe: 1,
      tglDiterima: '',
      status: 'Aktif',
      alamat: '',
      namaAyah: '',
      kerjaAyah: '',
      namaIbu: '',
      kerjaIbu: '',
      namaWali: '-',
      noHp: '',
      alamatOrtu: '',
      foto: '',
      nilai: defaultNilai,
      kepribadian: { kelakuan: 'A', kerajinan: 'A', kerapihan: 'A' },
      absensi: { sakit: 0, izin: 0, alpa: 0 },
      catatan: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function batchImportSantriFromCsv(
  validRows: ParsedSantriRow[],
  kelasId: string,
  waliEmail: string,
  mapelList: Mapel[]
): Promise<number> {
  if (validRows.length === 0) return 0;
  const defaultNilai: Record<string, number> = {};
  for (const m of mapelList) {
    defaultNilai[m.id] = 0;
  }

  const normalizedWaliEmail = sanitizeText(waliEmail, SCHEMA_LIMITS.emailMax).toLowerCase();
  const chunkSize = 400;
  let imported = 0;

  for (let i = 0; i < validRows.length; i += chunkSize) {
    const slice = validRows.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const row of slice) {
      const id = generateSafeDocId('s');
      batch.set(doc(db, 'santri', id), {
        nis: sanitizeText(row.nis, SCHEMA_LIMITS.nisMax),
        nisn: sanitizeText(row.nisn, SCHEMA_LIMITS.nisMax),
        nik: sanitizeText(row.nik, SCHEMA_LIMITS.nisMax),
        nama: sanitizeText(row.nama, SCHEMA_LIMITS.namaMax).toUpperCase(),
        namaArab: sanitizeText(row.namaArab, SCHEMA_LIMITS.namaMax),
        kelasId,
        waliEmail: normalizedWaliEmail,
        tmptLahir: sanitizeText(row.tmptLahir, SCHEMA_LIMITS.tmptLahirMax),
        tglLahir: sanitizeText(row.tglLahir, SCHEMA_LIMITS.tglMax),
        jk: row.jk,
        anakKe: 1,
        tglDiterima: '',
        status: 'Aktif',
        alamat: sanitizeText(row.alamat, SCHEMA_LIMITS.alamatMax),
        namaAyah: sanitizeText(row.namaAyah, SCHEMA_LIMITS.namaMax),
        kerjaAyah: sanitizeText(row.kerjaAyah, SCHEMA_LIMITS.kerjaMax),
        namaIbu: sanitizeText(row.namaIbu, SCHEMA_LIMITS.namaMax),
        kerjaIbu: sanitizeText(row.kerjaIbu, SCHEMA_LIMITS.kerjaMax),
        namaWali: '-',
        noHp: sanitizeText(row.noHp, SCHEMA_LIMITS.noHpMax),
        alamatOrtu: sanitizeText(row.alamat, SCHEMA_LIMITS.alamatMax),
        foto: '',
        nilai: defaultNilai,
        kepribadian: { kelakuan: 'A', kerajinan: 'A', kerapihan: 'A' },
        absensi: { sakit: 0, izin: 0, alpa: 0 },
        catatan: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      imported++;
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'santri_csv_import');
    }
  }

  return imported;
}

export async function updateSantriBiodata(
  santriId: string,
  payload: Pick<
    Santri,
    | 'nis'
    | 'nisn'
    | 'nik'
    | 'nama'
    | 'namaArab'
    | 'tmptLahir'
    | 'tglLahir'
    | 'jk'
    | 'anakKe'
    | 'tglDiterima'
    | 'status'
    | 'alamat'
    | 'namaAyah'
    | 'kerjaAyah'
    | 'namaIbu'
    | 'kerjaIbu'
    | 'namaWali'
    | 'noHp'
    | 'alamatOrtu'
    | 'foto'
  >
): Promise<void> {
  const path = `santri/${santriId}`;
  try {
    await updateDoc(doc(db, 'santri', santriId), {
      nis: sanitizeText(payload.nis, SCHEMA_LIMITS.nisMax),
      nisn: sanitizeText(payload.nisn, SCHEMA_LIMITS.nisMax),
      nik: sanitizeText(payload.nik, SCHEMA_LIMITS.nisMax),
      nama: sanitizeText(payload.nama, SCHEMA_LIMITS.namaMax).toUpperCase(),
      namaArab: sanitizeText(payload.namaArab, SCHEMA_LIMITS.namaMax),
      tmptLahir: sanitizeText(payload.tmptLahir, SCHEMA_LIMITS.tmptLahirMax),
      tglLahir: sanitizeText(payload.tglLahir, SCHEMA_LIMITS.tglMax),
      jk: payload.jk,
      anakKe: clampNonNegativeInt(payload.anakKe, 30),
      tglDiterima: sanitizeText(payload.tglDiterima, SCHEMA_LIMITS.tglMax),
      status: payload.status,
      alamat: sanitizeText(payload.alamat, SCHEMA_LIMITS.alamatMax),
      namaAyah: sanitizeText(payload.namaAyah, SCHEMA_LIMITS.namaMax),
      kerjaAyah: sanitizeText(payload.kerjaAyah, SCHEMA_LIMITS.kerjaMax),
      namaIbu: sanitizeText(payload.namaIbu, SCHEMA_LIMITS.namaMax),
      kerjaIbu: sanitizeText(payload.kerjaIbu, SCHEMA_LIMITS.kerjaMax),
      namaWali: sanitizeText(payload.namaWali, SCHEMA_LIMITS.namaMax),
      noHp: sanitizeText(payload.noHp, SCHEMA_LIMITS.noHpMax),
      alamatOrtu: sanitizeText(payload.alamatOrtu, SCHEMA_LIMITS.alamatMax),
      foto: (payload.foto || '').slice(0, SCHEMA_LIMITS.imageDataUrlMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateSantriNilai(
  santriId: string,
  payload: {
    nilai: Record<string, number>;
    kepribadian: Kepribadian;
    absensi: Absensi;
    catatan: string;
  }
): Promise<void> {
  const path = `santri/${santriId}`;
  const cleanNilai: Record<string, number> = {};
  for (const [k, v] of Object.entries(payload.nilai)) {
    cleanNilai[k] = clampScore(v);
  }

  try {
    await updateDoc(doc(db, 'santri', santriId), {
      nilai: cleanNilai,
      kepribadian: {
        kelakuan: payload.kepribadian.kelakuan,
        kerajinan: payload.kepribadian.kerajinan,
        kerapihan: payload.kepribadian.kerapihan,
      },
      absensi: {
        sakit: clampNonNegativeInt(payload.absensi.sakit, 365),
        izin: clampNonNegativeInt(payload.absensi.izin, 365),
        alpa: clampNonNegativeInt(payload.absensi.alpa, 365),
      },
      catatan: sanitizeText(payload.catatan, SCHEMA_LIMITS.catatanMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSantri(santriId: string): Promise<void> {
  const path = `santri/${santriId}`;
  try {
    await deleteDoc(doc(db, 'santri', santriId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
