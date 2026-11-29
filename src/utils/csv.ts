import type { JenisKelamin, Kelas, Mapel, Santri } from '../types';
import { SCHEMA_LIMITS } from '../types';
import { autoToArabic } from './arabicAuto';
import { calculateSantriStats, getMapelForClass, getSantriRankInClass, sanitizeText } from './rapot';

export interface ParsedSantriRow {
  lineNumber: number;
  nis: string;
  nisn: string;
  nik: string;
  nama: string;
  namaArab: string;
  jk: JenisKelamin;
  tmptLahir: string;
  tglLahir: string;
  alamat: string;
  namaAyah: string;
  kerjaAyah: string;
  namaIbu: string;
  kerjaIbu: string;
  noHp: string;
  error?: string;
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerCsvDownload(filename: string, csvContent: string): void {
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSantriCsvTemplate(): void {
  const headers = [
    'nis',
    'nisn',
    'nik',
    'nama',
    'namaArab',
    'jk',
    'tmptLahir',
    'tglLahir',
    'alamat',
    'namaAyah',
    'kerjaAyah',
    'namaIbu',
    'kerjaIbu',
    'noHp',
  ];
  const sampleRow = [
    '202507003',
    '3123456791',
    '3671012345670003',
    'AHMAD FAUZI',
    'أحمد فوزي',
    'Laki-laki',
    'Tangerang',
    '2012-09-14',
    'Jl. Cantiga Rt 05 Rw 06 Petir Cipondoh',
    'Hendra',
    'Wiraswasta',
    'Aminah',
    'Ibu Rumah Tangga',
    '081234567891',
  ];
  const content = [headers.join(','), sampleRow.map(escapeCsvCell).join(',')].join('\r\n');
  triggerCsvDownload('template_import_santri_attahiyyah.csv', content);
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseSantriCsv(rawText: string): ParsedSantriRow[] {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const firstLine = lines[0];
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';

  const headerRow = splitCsvLine(firstLine, delimiter).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '')
  );

  const findIndex = (aliases: string[]): number =>
    headerRow.findIndex((h) => aliases.includes(h));

  const idxNis = findIndex(['nis', 'noqaid', 'nomorqaid', 'nomordaftarqaid']);
  const idxNisn = findIndex(['nisn']);
  const idxNik = findIndex(['nik']);
  const idxNama = findIndex(['nama', 'namalengkap', 'namasantri']);
  const idxNamaArab = findIndex(['namaarab', 'arab']);
  const idxJk = findIndex(['jk', 'jeniskelamin', 'gender']);
  const idxTmpt = findIndex(['tmptlahir', 'tempatlahir']);
  const idxTgl = findIndex(['tgllahir', 'tanggallahir']);
  const idxAlamat = findIndex(['alamat', 'alamatsantri']);
  const idxAyah = findIndex(['namaayah', 'ayah']);
  const idxKerjaAyah = findIndex(['kerjaayah', 'pekerjaanayah']);
  const idxIbu = findIndex(['namaibu', 'ibu']);
  const idxKerjaIbu = findIndex(['kerjaibu', 'pekerjaanibu']);
  const idxHp = findIndex(['nohp', 'hp', 'telepon', 'whatsapp', 'wa']);

  const rows: ParsedSantriRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], delimiter);
    const getCol = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx] : '');

    const nis = sanitizeText(getCol(idxNis), SCHEMA_LIMITS.nisMax);
    const nama = sanitizeText(getCol(idxNama), SCHEMA_LIMITS.namaMax).toUpperCase();
    const rawJk = getCol(idxJk).toLowerCase();
    const jk: JenisKelamin =
      rawJk.startsWith('p') || rawJk.includes('perempuan') || rawJk.includes('wanita')
        ? 'Perempuan'
        : 'Laki-laki';

    let error: string | undefined;
    if (!nis) error = 'NIS kosong';
    else if (!nama) error = 'Nama kosong';

    rows.push({
      lineNumber: i + 1,
      nis,
      nisn: sanitizeText(getCol(idxNisn), SCHEMA_LIMITS.nisMax),
      nik: sanitizeText(getCol(idxNik), SCHEMA_LIMITS.nisMax),
      nama,
      namaArab:
        sanitizeText(getCol(idxNamaArab), SCHEMA_LIMITS.namaMax) ||
        (nama ? sanitizeText(autoToArabic(nama, 'name'), SCHEMA_LIMITS.namaMax) : ''),
      jk,
      tmptLahir: sanitizeText(getCol(idxTmpt), SCHEMA_LIMITS.tmptLahirMax),
      tglLahir: sanitizeText(getCol(idxTgl), SCHEMA_LIMITS.tglMax),
      alamat: sanitizeText(getCol(idxAlamat), SCHEMA_LIMITS.alamatMax),
      namaAyah: sanitizeText(getCol(idxAyah), SCHEMA_LIMITS.namaMax),
      kerjaAyah: sanitizeText(getCol(idxKerjaAyah), SCHEMA_LIMITS.kerjaMax),
      namaIbu: sanitizeText(getCol(idxIbu), SCHEMA_LIMITS.namaMax),
      kerjaIbu: sanitizeText(getCol(idxKerjaIbu), SCHEMA_LIMITS.kerjaMax),
      noHp: sanitizeText(getCol(idxHp), SCHEMA_LIMITS.noHpMax),
      error,
    });
  }

  return rows;
}

export function exportClassLegerCsv(
  kelas: Kelas | undefined,
  santriList: Santri[],
  mapelList: Mapel[]
): void {
  const orderedMapel = kelas ? getMapelForClass(kelas, mapelList) : [...mapelList].sort((a, b) => a.urutan - b.urutan);
  const classSantri = kelas
    ? santriList.filter((s) => s.kelasId === kelas.id)
    : santriList;

  const sortedSantri = [...classSantri].sort((a, b) => {
    const rankA = getSantriRankInClass(a.id, santriList, orderedMapel);
    const rankB = getSantriRankInClass(b.id, santriList, orderedMapel);
    return rankA - rankB || a.nama.localeCompare(b.nama);
  });

  const headers = [
    'Ranking',
    'NIS',
    'NISN',
    'Nama Santri',
    'Nama Arab',
    'JK',
    ...orderedMapel.map((m) => `[${m.kategori}] ${m.nama}`),
    'Jumlah',
    'Rata-rata',
    'Kelakuan',
    'Kerajinan',
    'Kerapihan',
    'Sakit',
    'Izin',
    'Alpa',
    'Catatan Wali Kelas',
  ];

  const rows = sortedSantri.map((s) => {
    const stats = calculateSantriStats(s, orderedMapel);
    const rank = getSantriRankInClass(s.id, santriList, orderedMapel);
    return [
      rank,
      s.nis,
      s.nisn || '',
      s.nama,
      s.namaArab || '',
      s.jk,
      ...orderedMapel.map((m) => s.nilai?.[m.id] ?? 0),
      stats.total,
      stats.avg,
      s.kepribadian?.kelakuan || 'A',
      s.kepribadian?.kerajinan || 'A',
      s.kepribadian?.kerapihan || 'A',
      s.absensi?.sakit ?? 0,
      s.absensi?.izin ?? 0,
      s.absensi?.alpa ?? 0,
      s.catatan || '',
    ].map(escapeCsvCell);
  });

  const safeClassName = (kelas?.nama || 'Semua_Kelas')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');
  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join(
    '\r\n'
  );
  triggerCsvDownload(`leger_nilai_${safeClassName}.csv`, csvContent);
}
