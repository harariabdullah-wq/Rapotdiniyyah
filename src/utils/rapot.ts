import type { Kelas, KepribadianCode, Mapel, Santri } from '../types';
import { SCHEMA_LIMITS } from '../types';

export function toArabicDigits(strOrNum: string | number | null | undefined): string {
  if (strOrNum === null || strOrNum === undefined) return '٠';
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(strOrNum).replace(/[0-9]/g, (w) => digits[parseInt(w, 10)]);
}

export function terbilangIndonesia(n: number | string): string {
  const num = Math.round(Number(n) || 0);
  if (num === 0) return 'Nol';
  if (num === 100) return 'Seratus';

  const satuan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];
  if (num < 12) return satuan[num];
  if (num < 20) return `${satuan[num - 10]} Belas`;
  if (num < 100) {
    const puluhan = Math.floor(num / 10);
    const sisa = num % 10;
    return `${satuan[puluhan]} Puluh${sisa ? ` ${satuan[sisa]}` : ''}`;
  }
  return String(num);
}

export function terbilangArab(n: number | string): string {
  const num = Math.round(Number(n) || 0);
  if (num === 0) return 'صفر';
  if (num === 100) return 'مائة';

  const units = [
    '',
    'واحد',
    'اثنان',
    'ثلاثة',
    'أربعة',
    'خمسة',
    'ستة',
    'سبعة',
    'ثمانية',
    'تسعة',
    'عشرة',
  ];
  const teens = [
    'عشر',
    'إحدى عشر',
    'اثنا عشر',
    'ثلاثة عشر',
    'أربعة عشر',
    'خمسة عشر',
    'ستة عشر',
    'سبعة عشر',
    'ثمانية عشر',
    'تسعة عشر',
  ];
  const tens = [
    '',
    'عشرة',
    'عشرون',
    'ثلاثون',
    'أربعون',
    'خمسون',
    'ستون',
    'سبعون',
    'ثمانون',
    'تسعون',
  ];

  if (num <= 10) return units[num];
  if (num < 20) return teens[num - 10];
  if (num < 100) {
    const u = num % 10;
    const t = Math.floor(num / 10);
    if (u === 0) return tens[t];
    if (u === 2) return `اثناني و ${tens[t]}`;
    return `${units[u]} و ${tens[t]}`;
  }
  return String(num);
}

export function predikatKepribadian(code: KepribadianCode | string): string {
  switch (code) {
    case 'A':
      return 'Sangat Baik';
    case 'B':
      return 'Baik';
    case 'C':
      return 'Cukup';
    case 'D':
      return 'Kurang';
    default:
      return 'Sangat Baik';
  }
}

export function getMapelForClass(kelas: Kelas | undefined, allMapel: Mapel[]): Mapel[] {
  const sorted = [...allMapel].sort((a, b) => a.urutan - b.urutan);
  if (!kelas || !Array.isArray(kelas.mapelIds)) {
    return sorted;
  }
  const allowedIds = new Set(kelas.mapelIds);
  return sorted.filter((m) => allowedIds.has(m.id));
}

export function calculateSantriStats(santri: Santri, mapelList: Mapel[]): { total: number; avg: number } {
  const activeMapelIds = mapelList.map((m) => m.id);
  const count = activeMapelIds.length || 1;
  const total = activeMapelIds.reduce((sum, id) => sum + (Number(santri.nilai?.[id]) || 0), 0);
  const avg = Math.round(total / count);
  return { total, avg };
}

export function getSantriRankInClass(
  santriId: string,
  allSantri: Santri[],
  mapelList: Mapel[]
): number {
  const target = allSantri.find((s) => s.id === santriId);
  if (!target) return 1;
  const classmates = allSantri
    .filter((s) => s.kelasId === target.kelasId)
    .map((s) => ({
      id: s.id,
      total: calculateSantriStats(s, mapelList).total,
      nama: s.nama,
    }))
    .sort((a, b) => b.total - a.total || a.nama.localeCompare(b.nama));

  const idx = classmates.findIndex((item) => item.id === santriId);
  return idx >= 0 ? idx + 1 : 1;
}

export function isSantriNilaiComplete(santri: Santri, mapelList: Mapel[]): boolean {
  if (mapelList.length === 0) return false;
  return mapelList.every((m) => {
    const v = santri.nilai?.[m.id];
    return typeof v === 'number' && v > 0;
  });
}

export function sanitizeText(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function clampScore(value: number | string): number {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function clampNonNegativeInt(value: number | string, max = 365): number {
  const num = Number(value);
  if (Number.isNaN(num)) return 0;
  return Math.max(0, Math.min(max, Math.round(num)));
}

export function generateSafeDocId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung kompresi gambar.'));
          return;
        }
        if (mimeType === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL(mimeType, quality);
        if (dataUrl.length > SCHEMA_LIMITS.imageDataUrlMax) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        }
        if (dataUrl.length > SCHEMA_LIMITS.imageDataUrlMax) {
          reject(new Error('Ukuran gambar terlalu besar setelah dikompresi. Gunakan gambar lebih kecil.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
