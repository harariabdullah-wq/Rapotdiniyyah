import {
  Download,
  Edit3,
  FileSpreadsheet,
  Printer,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { batchImportSantriFromCsv, deleteSantri } from '../../services/firestoreService';
import type { AppTab, Kelas, Mapel, Santri, UserSession } from '../../types';
import {
  downloadSantriCsvTemplate,
  exportClassLegerCsv,
  parseSantriCsv,
  type ParsedSantriRow,
} from '../../utils/csv';
import { calculateSantriStats, getMapelForClass, getSantriRankInClass } from '../../utils/rapot';

interface SantriViewProps {
  session: UserSession;
  kelasList: Kelas[];
  mapelList: Mapel[];
  santriList: Santri[];
  selectedClassId: string;
  onSelectClass: (kelasId: string) => void;
  onSelectSantriForTab: (santriId: string, tab: AppTab) => void;
  onOpenAddSantri: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function SantriView({
  session,
  kelasList,
  mapelList,
  santriList,
  selectedClassId,
  onSelectClass,
  onSelectSantriForTab,
  onOpenAddSantri,
  onNotify,
}: SantriViewProps) {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Santri | null>(null);
  const [deleting, setDeleting] = useState(false);

  // CSV Import Modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importKelasId, setImportKelasId] = useState<string>(
    selectedClassId !== 'ALL' ? selectedClassId : kelasList[0]?.id || ''
  );
  const [parsedRows, setParsedRows] = useState<ParsedSantriRow[]>([]);
  const [importing, setImporting] = useState(false);

  const activeKelas = kelasList.find((k) => k.id === selectedClassId);

  const filteredSantri = useMemo(() => {
    const base =
      selectedClassId === 'ALL'
        ? santriList
        : santriList.filter((s) => s.kelasId === selectedClassId);
    const q = search.trim().toLowerCase();
    const list = q
      ? base.filter(
          (s) =>
            s.nama.toLowerCase().includes(q) ||
            s.nis.toLowerCase().includes(q) ||
            (s.namaArab || '').includes(q)
        )
      : base;

    return [...list].sort((a, b) => a.nama.localeCompare(b.nama));
  }, [santriList, selectedClassId, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSantri(deleteTarget.id);
      onNotify(`Data santri ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch {
      onNotify('Gagal menghapus data santri.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const rows = parseSantriCsv(text);
      setParsedRows(rows);
      if (rows.length === 0) {
        onNotify('File CSV kosong atau header kolom tidak dikenali (pastikan ada kolom nis dan nama).', 'error');
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleExecuteImport = async () => {
    const targetClass = kelasList.find((k) => k.id === importKelasId);
    if (!targetClass) {
      onNotify('Pilih kelas tujuan terlebih dahulu.', 'error');
      return;
    }
    const validRows = parsedRows.filter((r) => !r.error);
    if (validRows.length === 0) {
      onNotify('Tidak ada baris valid untuk diimpor.', 'error');
      return;
    }
    setImporting(true);
    try {
      const targetMapel = getMapelForClass(targetClass, mapelList);
      const count = await batchImportSantriFromCsv(
        validRows,
        targetClass.id,
        targetClass.waliEmail,
        targetMapel
      );
      onNotify(`${count} santri berhasil diimpor ke ${targetClass.nama}!`);
      setShowImportModal(false);
      setParsedRows([]);
    } catch {
      onNotify('Gagal mengimpor data santri ke Firestore.', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleExportLeger = () => {
    if (filteredSantri.length === 0) {
      onNotify('Tidak ada data santri untuk diekspor.', 'error');
      return;
    }
    exportClassLegerCsv(activeKelas, santriList, mapelList);
    onNotify('Leger nilai kelas berhasil diunduh (CSV siap buka di Excel).');
  };

  const validImportCount = parsedRows.filter((r) => !r.error).length;

  return (
    <div className="p-6 space-y-5 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Santri Marhalah</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {filteredSantri.length} santri ditampilkan
            {activeKelas ? ` · ${activeKelas.nama}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportKelasId(
                selectedClassId !== 'ALL' ? selectedClassId : kelasList[0]?.id || ''
              );
              setParsedRows([]);
              setShowImportModal(true);
            }}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600" />
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportLeger}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export Leger Excel</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddSantri}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Tambah Santri</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIS, atau nama Arab..."
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {session.role === 'admin' && kelasList.length > 0 && (
          <select
            value={selectedClassId}
            onChange={(e) => onSelectClass(e.target.value)}
            aria-label="Filter kelas"
            className="px-3.5 py-2.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">Semua Kelas</option>
            {kelasList.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[680px]">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[11px] font-bold">
            <tr>
              <th className="p-3.5 w-14 text-center">Rank</th>
              <th className="p-3.5">NIS</th>
              <th className="p-3.5">Nama Santri</th>
              <th className="p-3.5">Nama Arab</th>
              <th className="p-3.5">JK</th>
              <th className="p-3.5 text-right">Total / Avg</th>
              <th className="p-3.5 text-right">Aksi Cepat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredSantri.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500">
                  Belum ada data santri yang cocok. Gunakan tombol &ldquo;Tambah Santri&rdquo; atau
                  &ldquo;Import CSV&rdquo;.
                </td>
              </tr>
            ) : (
              filteredSantri.map((s) => {
                const kelasObj = kelasList.find((k) => k.id === s.kelasId);
                const classMapel = getMapelForClass(kelasObj, mapelList);
                const stats = calculateSantriStats(s, classMapel);
                const rank = getSantriRankInClass(s.id, santriList, classMapel);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 text-center font-bold text-emerald-700 tabular-nums">
                      #{rank}
                    </td>
                    <td className="p-3.5 font-mono font-semibold text-slate-700 tabular-nums">
                      {s.nis}
                    </td>
                    <td className="p-3.5 font-bold text-slate-800">{s.nama}</td>
                    <td className="p-3.5 font-amiri text-emerald-700 text-base">
                      {s.namaArab || '-'}
                    </td>
                    <td className="p-3.5 text-slate-600">{s.jk}</td>
                    <td className="p-3.5 text-right font-bold tabular-nums text-slate-800">
                      {stats.total}{' '}
                      <span className="font-normal text-slate-500">({stats.avg})</span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex justify-end items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectSantriForTab(s.id, 'biodata')}
                          title="Biodata Detail"
                          className="p-1.5 bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg transition-colors"
                        >
                          <UserCheck className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectSantriForTab(s.id, 'input-nilai')}
                          title="Input Nilai"
                          className="p-1.5 bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectSantriForTab(s.id, 'cetak-rapot')}
                          title="Cetak Rapot"
                          className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          title="Hapus Santri"
                          className="p-1.5 bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Hapus Data Santri?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Data biodata dan nilai milik <strong>{deleteTarget.nama}</strong> (NIS{' '}
                {deleteTarget.nis}) akan dihapus permanen.
              </p>
            </div>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-xl"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Import CSV Massal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Import Daftar Santri (CSV)</h3>
                <p className="text-xs text-slate-500">
                  Unggah file CSV sesuai template untuk menambahkan banyak santri sekaligus.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kelas Tujuan
                  </label>
                  <select
                    value={importKelasId}
                    onChange={(e) => setImportKelasId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {kelasList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={downloadSantriCsvTemplate}
                    className="w-full px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span>Unduh Template CSV</span>
                  </button>
                </div>
              </div>

              <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-400 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50">
                <Upload className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">
                  Klik untuk memilih file CSV (.csv)
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Kolom wajib: <code>nis</code>, <code>nama</code>. Opsional: <code>namaArab</code>,{' '}
                  <code>jk</code>, <code>nisn</code>, <code>tmptLahir</code>, <code>tglLahir</code>,{' '}
                  <code>alamat</code>, <code>namaAyah</code>, <code>namaIbu</code>, <code>noHp</code>.
                </p>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileChange}
                  className="hidden"
                />
              </label>

              {parsedRows.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      Pratinjau Data ({validImportCount} valid dari {parsedRows.length} baris)
                    </span>
                  </div>
                  <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-56 overflow-y-auto">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-50 text-slate-500 border-b sticky top-0">
                        <tr>
                          <th className="p-2">Baris</th>
                          <th className="p-2">NIS</th>
                          <th className="p-2">Nama</th>
                          <th className="p-2">Nama Arab</th>
                          <th className="p-2">JK</th>
                          <th className="p-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedRows.map((row) => (
                          <tr
                            key={row.lineNumber}
                            className={row.error ? 'bg-rose-50/70' : 'bg-white'}
                          >
                            <td className="p-2 font-mono text-slate-400">{row.lineNumber}</td>
                            <td className="p-2 font-mono">{row.nis || '-'}</td>
                            <td className="p-2 font-semibold">{row.nama || '-'}</td>
                            <td className="p-2 font-amiri text-sm">{row.namaArab || '-'}</td>
                            <td className="p-2">{row.jk}</td>
                            <td className="p-2">
                              {row.error ? (
                                <span className="text-rose-600 font-bold">{row.error}</span>
                              ) : (
                                <span className="text-emerald-700 font-bold">Siap Impor</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50/50">
              <button
                type="button"
                disabled={importing}
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importing || validImportCount === 0}
                onClick={() => void handleExecuteImport()}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl"
              >
                {importing ? 'Mengimpor...' : `Simpan ${validImportCount} Santri`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
