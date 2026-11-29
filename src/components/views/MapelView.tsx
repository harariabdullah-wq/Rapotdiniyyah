import { CheckSquare, Edit2, Plus, Square, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  assignMapelToClasses,
  createMapel,
  deleteMapel,
  updateKelasMapelIds,
  updateMapel,
} from '../../services/firestoreService';
import type { Kelas, Mapel, MapelKategori } from '../../types';
import { SCHEMA_LIMITS } from '../../types';
import { autoToArabic } from '../../utils/arabicAuto';
import { getMapelForClass } from '../../utils/rapot';
import { ArabicInput } from '../ArabicInput';

interface MapelViewProps {
  mapelList: Mapel[];
  kelasList: Kelas[];
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const KATEGORI_LABELS: Record<MapelKategori, string> = {
  A: 'A · Tes Tulis (الكتابة)',
  B: 'B · Qiroatul Kutub (القراءة الكتب)',
  C: 'C · Muhafadzoh (المحافظة)',
  D: 'D · Program Unggulan (نشاط الافضلية)',
};

export function MapelView({ mapelList, kelasList, onNotify }: MapelViewProps) {
  const [selectedKelasFilter, setSelectedKelasFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Mapel | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Mapel | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingMapelId, setTogglingMapelId] = useState<string | null>(null);

  const orderedMapel = useMemo(
    () => [...mapelList].sort((a, b) => a.urutan - b.urutan),
    [mapelList]
  );

  const activeFilterKelas = useMemo(
    () => kelasList.find((k) => k.id === selectedKelasFilter),
    [kelasList, selectedKelasFilter]
  );

  const activeKelasMapelIdSet = useMemo(() => {
    if (!activeFilterKelas) return new Set<string>();
    return new Set(getMapelForClass(activeFilterKelas, orderedMapel).map((m) => m.id));
  }, [activeFilterKelas, orderedMapel]);

  const [form, setForm] = useState({
    kategori: 'A' as MapelKategori,
    nama: '',
    namaArab: '',
    urutan: orderedMapel.length + 1,
    assignedKelasIds: [] as string[],
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      kategori: 'A',
      nama: '',
      namaArab: '',
      urutan: orderedMapel.length + 1,
      assignedKelasIds:
        selectedKelasFilter !== 'ALL' ? [selectedKelasFilter] : kelasList.map((k) => k.id),
    });
    setModalOpen(true);
  };

  const openEdit = (m: Mapel) => {
    setEditing(m);
    const assigned = kelasList
      .filter((k) => getMapelForClass(k, orderedMapel).some((item) => item.id === m.id))
      .map((k) => k.id);
    setForm({
      kategori: m.kategori,
      nama: m.nama,
      namaArab: m.namaArab,
      urutan: m.urutan,
      assignedKelasIds: assigned,
    });
    setModalOpen(true);
  };

  const handleNamaChange = (nextNama: string) => {
    setForm((prev) => {
      const prevAuto = prev.nama ? autoToArabic(prev.nama, 'mapel') : '';
      const shouldAutoSync = !prev.namaArab || prev.namaArab === prevAuto;
      return {
        ...prev,
        nama: nextNama,
        namaArab: shouldAutoSync
          ? autoToArabic(nextNama, 'mapel').slice(0, SCHEMA_LIMITS.namaMax)
          : prev.namaArab,
      };
    });
  };

  const toggleFormKelas = (kelasId: string) => {
    setForm((prev) => ({
      ...prev,
      assignedKelasIds: prev.assignedKelasIds.includes(kelasId)
        ? prev.assignedKelasIds.filter((id) => id !== kelasId)
        : [...prev.assignedKelasIds, kelasId],
    }));
  };

  const handleToggleMapelForActiveKelas = async (mapel: Mapel) => {
    if (!activeFilterKelas) return;
    setTogglingMapelId(mapel.id);
    try {
      const currentIds = getMapelForClass(activeFilterKelas, orderedMapel).map((m) => m.id);
      const isEnabled = currentIds.includes(mapel.id);
      const nextIds = isEnabled
        ? currentIds.filter((id) => id !== mapel.id)
        : [...currentIds, mapel.id];
      await updateKelasMapelIds(activeFilterKelas.id, nextIds);
      onNotify(
        isEnabled
          ? `${mapel.nama} dinonaktifkan di kelas ${activeFilterKelas.nama}.`
          : `${mapel.nama} diaktifkan di kelas ${activeFilterKelas.nama}.`,
        'info'
      );
    } catch {
      onNotify('Gagal mengubah status mata pelajaran untuk kelas ini.', 'error');
    } finally {
      setTogglingMapelId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanNamaArab = form.namaArab.trim() || autoToArabic(form.nama, 'mapel');
      if (editing) {
        await updateMapel(editing.id, {
          kategori: form.kategori,
          nama: form.nama,
          namaArab: cleanNamaArab,
          urutan: form.urutan,
        });
        await assignMapelToClasses(editing.id, form.assignedKelasIds, kelasList, orderedMapel);
        onNotify(`Mata pelajaran ${form.nama} berhasil diperbarui.`);
      } else {
        const newId = await createMapel({
          kategori: form.kategori,
          nama: form.nama,
          namaArab: cleanNamaArab,
          urutan: form.urutan,
        });
        await assignMapelToClasses(newId, form.assignedKelasIds, kelasList, orderedMapel);
        onNotify(
          `Mata pelajaran ${form.nama} ditambahkan ke ${form.assignedKelasIds.length} kelas!`
        );
      }
      setModalOpen(false);
    } catch {
      onNotify('Gagal menyimpan mata pelajaran.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteMapel(deleteTarget.id, kelasList);
      onNotify(`Mata pelajaran ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch {
      onNotify('Gagal menghapus mata pelajaran.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-5 pb-24 lg:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Kelola Mata Pelajaran</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur master mata pelajaran bilingual dan tentukan mata pelajaran khusus untuk setiap
            kelas.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 self-start sm:self-auto transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Mapel</span>
        </button>
      </div>

      {/* Filter Kelas untuk Mengatur Kurikulum Per Kelas */}
      {kelasList.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedKelasFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                selectedKelasFilter === 'ALL'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua Master ({orderedMapel.length})
            </button>
            {kelasList.map((k) => {
              const count = getMapelForClass(k, orderedMapel).length;
              const isSelected = selectedKelasFilter === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedKelasFilter(k.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  <span>{k.nama}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          {activeFilterKelas && (
            <span className="text-[11px] font-medium text-emerald-700">
              Centang mata pelajaran yang aktif di <strong>{activeFilterKelas.nama}</strong>
            </span>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[680px]">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[11px] font-bold">
            <tr>
              {activeFilterKelas && (
                <th className="p-3.5 w-24 text-center">Aktif di Kelas</th>
              )}
              <th className="p-3.5 w-14 text-center">Urut</th>
              <th className="p-3.5">Kategori</th>
              <th className="p-3.5">Nama Indonesia</th>
              <th className="p-3.5">Nama Arab</th>
              {!activeFilterKelas && <th className="p-3.5">Diterapkan di</th>}
              <th className="p-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orderedMapel.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  Belum ada mata pelajaran. Klik &ldquo;Tambah Mapel&rdquo; untuk menambahkan.
                </td>
              </tr>
            ) : (
              orderedMapel.map((m) => {
                const isActiveInClass = activeFilterKelas
                  ? activeKelasMapelIdSet.has(m.id)
                  : true;
                const usedByCount = kelasList.filter((k) =>
                  getMapelForClass(k, orderedMapel).some((item) => item.id === m.id)
                ).length;

                return (
                  <tr
                    key={m.id}
                    className={`transition-colors ${
                      activeFilterKelas && !isActiveInClass
                        ? 'bg-slate-50/40 opacity-60 hover:opacity-100'
                        : 'hover:bg-slate-50/70'
                    }`}
                  >
                    {activeFilterKelas && (
                      <td className="p-3.5 text-center">
                        <button
                          type="button"
                          disabled={togglingMapelId === m.id}
                          onClick={() => void handleToggleMapelForActiveKelas(m)}
                          title={
                            isActiveInClass
                              ? `Nonaktifkan di ${activeFilterKelas.nama}`
                              : `Aktifkan di ${activeFilterKelas.nama}`
                          }
                          className="inline-flex items-center justify-center p-1 rounded-lg hover:bg-emerald-50 transition-colors disabled:opacity-50"
                        >
                          {isActiveInClass ? (
                            <CheckSquare className="w-4.5 h-4.5 text-emerald-600" />
                          ) : (
                            <Square className="w-4.5 h-4.5 text-slate-300" />
                          )}
                        </button>
                      </td>
                    )}
                    <td className="p-3.5 text-center font-bold text-slate-500 tabular-nums">
                      {m.urutan}
                    </td>
                    <td className="p-3.5 font-semibold text-emerald-700">
                      {KATEGORI_LABELS[m.kategori].split(' (')[0]}{' '}
                      <span className="font-amiri text-sm text-emerald-800">
                        ({KATEGORI_LABELS[m.kategori].split(' (')[1]}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-slate-800">{m.nama}</td>
                    <td className="p-3.5 font-amiri text-emerald-700 text-base" dir="rtl">
                      {m.namaArab}
                    </td>
                    {!activeFilterKelas && (
                      <td className="p-3.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                        {usedByCount} / {kelasList.length} kelas
                      </td>
                    )}
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          title="Edit Mapel"
                          className="p-2 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          title="Hapus Mapel"
                          className="p-2 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editing ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="p-6 space-y-3.5 text-xs overflow-y-auto flex-1"
            >
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Kategori Rapot</label>
                  <select
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value as MapelKategori })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {(['A', 'B', 'C', 'D'] as const).map((k) => (
                      <option key={k} value={k}>
                        {KATEGORI_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Urutan</label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    required
                    value={form.urutan}
                    onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-2 tabular-nums bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Mata Pelajaran (Indonesia)
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.nama}
                  onChange={(e) => handleNamaChange(e.target.value)}
                  placeholder="Contoh: Nahwu, Shorof, Fathul Qorib"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Mata Pelajaran (Arab — Otomatis)
                </label>
                <ArabicInput
                  required
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.namaArab}
                  onValueChange={(val) => setForm((prev) => ({ ...prev, namaArab: val }))}
                  sourceText={form.nama}
                  arabicContext="mapel"
                  placeholder="النحو"
                />
              </div>

              {/* Pilih Kelas yang Menggunakan Mata Pelajaran Ini */}
              {kelasList.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-bold text-slate-700">
                      Terapkan ke Kelas ({form.assignedKelasIds.length}/{kelasList.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          assignedKelasIds:
                            prev.assignedKelasIds.length === kelasList.length
                              ? []
                              : kelasList.map((k) => k.id),
                        }))
                      }
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      {form.assignedKelasIds.length === kelasList.length
                        ? 'Batal Semua'
                        : 'Pilih Semua'}
                    </button>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-2 bg-slate-50/50">
                    {kelasList.map((k) => {
                      const checked = form.assignedKelasIds.includes(k.id);
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => toggleFormKelas(k.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                            checked
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {checked ? (
                              <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className="font-semibold truncate">{k.nama}</span>
                          </span>
                          <span className="font-amiri text-xs text-emerald-700 shrink-0">
                            {k.namaArab}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Mapel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Hapus Mata Pelajaran?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Mata pelajaran <strong>{deleteTarget.nama}</strong> akan dihapus dari daftar master
                dan seluruh kelas yang menggunakannya.
              </p>
            </div>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 rounded-xl"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
