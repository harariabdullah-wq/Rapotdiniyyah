export type MapelKategori = 'A' | 'B' | 'C' | 'D';
export type KepribadianCode = 'A' | 'B' | 'C' | 'D';
export type JenisKelamin = 'Laki-laki' | 'Perempuan';
export type SantriStatus = 'Aktif' | 'Nonaktif' | 'Lulus' | 'Pindah';
export type WaliStatus = 'Aktif' | 'Nonaktif';
export type PrintPaperSize = 'F4' | 'A4';
export type PreviewZoom = 'fit' | '75' | '100';

export type AppTab =
  | 'dashboard'
  | 'santri'
  | 'biodata'
  | 'input-nilai'
  | 'cetak-rapot'
  | 'kelas'
  | 'wali-kelas'
  | 'mapel'
  | 'pengaturan';

export interface MadrasahProfile {
  nama: string;
  alamat: string;
  kepala: string;
  kepalaIndo: string;
  tahunAjaran: string;
  semester: string;
  tglRapot: string;
  tglRapotArab: string;
  logoUrl: string;
  ttdKepalaUrl: string;
  kopBaris1: string;
  kopBaris2: string;
  judulRapot: string;
}

export interface Mapel {
  id: string;
  schoolId: 'attahiyyah';
  kategori: MapelKategori;
  nama: string;
  namaArab: string;
  urutan: number;
}

export interface Kelas {
  id: string;
  nama: string;
  namaArab: string;
  waliKelas: string;
  waliEmail: string;
  mapelIds?: string[];
}

export interface WaliKelas {
  id: string;
  nama: string;
  email: string;
  kelasId: string;
  noHp: string;
  status: WaliStatus;
  ttdUrl: string;
}

export interface Kepribadian {
  kelakuan: KepribadianCode;
  kerajinan: KepribadianCode;
  kerapihan: KepribadianCode;
}

export interface Absensi {
  sakit: number;
  izin: number;
  alpa: number;
}

export interface Santri {
  id: string;
  nis: string;
  nisn: string;
  nik: string;
  nama: string;
  namaArab: string;
  kelasId: string;
  waliEmail: string;
  tmptLahir: string;
  tglLahir: string;
  jk: JenisKelamin;
  anakKe: number;
  tglDiterima: string;
  status: SantriStatus;
  alamat: string;
  namaAyah: string;
  kerjaAyah: string;
  namaIbu: string;
  kerjaIbu: string;
  namaWali: string;
  noHp: string;
  alamatOrtu: string;
  foto: string;
  nilai: Record<string, number>;
  kepribadian: Kepribadian;
  absensi: Absensi;
  catatan: string;
}

export interface UserSession {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'admin' | 'wali' | 'unauthorized';
  waliRecord?: WaliKelas | null;
}

export type PrintJob =
  | { type: 'rapot-single'; santriId: string; paperSize: PrintPaperSize }
  | { type: 'rapot-massal'; kelasId: string; paperSize: PrintPaperSize }
  | { type: 'biodata'; santriId: string; paperSize: PrintPaperSize };

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const SCHEMA_LIMITS = {
  namaMax: 120,
  namaMadrasahMax: 150,
  alamatMax: 300,
  emailMax: 150,
  nisMax: 40,
  noHpMax: 40,
  tmptLahirMax: 80,
  tglMax: 30,
  tglRapotMax: 80,
  kerjaMax: 100,
  catatanMax: 1000,
  tahunAjaranMax: 30,
  semesterMax: 50,
  kopBarisMax: 200,
  judulRapotMax: 120,
  imageDataUrlMax: 240000,
} as const;
