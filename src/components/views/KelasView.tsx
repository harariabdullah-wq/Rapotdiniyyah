import { BookMarked, Building, CheckSquare, Edit2, Plus, Square, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  createKelas,
  deleteKelas,
  updateKelasMapelIds,
  updateKelasWithSync,
} from '../../services/firestoreService';
import type { Kelas, Mapel, MapelKategori, Santri, WaliKelas } from '../../types';
import { SCHEMA_LIMITS } from '../../types';
import { autoToArabic } from '../../utils/arabicAuto';
import { getMapelForClass } from '../../utils/rapot';
import { ArabicInput } from '../ArabicInput';

interface KelasViewProps {
  kelasList: Kelas[];
  mapelList: Mapel[];
  santriList: Santri[];
  waliList: WaliKelas[];
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const KATEGORI_GROUPS: Array<{ kode: MapelKategori; label: string }> = [
  { kode: 'A', label: 'A · Tes Tulis (الكتابة)' },
  { kode: 'B', label: 'B · Qiroatul Kutub (القراءة الكتب)' },
  { kode: 'C', label: 'C · Muhafadzoh (المحافظة)' },
  { kode: 'D', label: 'D · Program Unggulan (نشاط الافضلية)' },
];

export function KelasView({
  kelasList,
  mapelList,
  santriList,
  waliList,
  onNotify,
}: KelasViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Kelas | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Kelas | null>(null);
  const [mapelModalKelas, setMapelModalKelas] = useState<Kelas | null>(null);
  const [mapelModalSelectedIds, setMapelModalSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const orderedMapel = useMemo(
    () => [...mapelList].sort((a, b) => a.urutan - b.urutan),
    [mapelList]
  );

  const [form, setForm] = useState({
    nama: '',
    namaArab: '',
    waliKelas: '',
    waliEmail: '',
    mapelIds: [] as string[],
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      nama: '',
      namaArab: '',
      waliKelas: '',
      waliEmail: '',
      mapelIds: orderedMapel.map((m) => m.id),
    });
    setModalOpen(true);
  };

  const openEdit = (k: Kelas) => {
    setEditing(k);
    setForm({
      nama: k.nama,
      namaArab: k.namaArab,
      waliKelas: k.waliKelas,
      waliEmail: k.waliEmail,
      mapelIds: getMapelForClass(k, orderedMapel).map((m) => m.id),
    });
    setModalOpen(true);
  };

  const openMapelConfig = (k: Kelas) => {
    setMapelModalKelas(k);
    setMapelModalSelectedIds(getMapelForClass(k, orderedMapel).map((m) => m.id));
  };

  const handleNamaChange = (nextNama: string) => {
    setForm((prev) => {
      const prevAuto = prev.nama ? autoToArabic(prev.nama, 'kelas') : '';
      const shouldAutoSync = !prev.namaArab || prev.namaArab === prevAuto;
      return {
        ...prev,
        nama: nextNama,
        namaArab: shouldAutoSync
          ? autoToArabic(nextNama, 'kelas').slice(0, SCHEMA_LIMITS.namaMax)
          : prev.namaArab,
      };
    });
  };

  const toggleFormMapel = (mapelId: string) => {
    setForm((prev) => ({
      ...prev,
      mapelIds: prev.mapelIds.includes(mapelId)
        ? prev.mapelIds.filter((id) => id !== mapelId)
        : [...prev.mapelIds, mapelId],
    }));
  };

  const toggleConfigMapel = (mapelId: string) => {
    setMapelModalSelectedIds((prev) =>
      prev.includes(mapelId) ? prev.filter((id) => id !== mapelId) : [...prev, mapelId]
    );
  };

  const handleSelectWaliPreset = (waliId: string) => {
    const w = waliList.find((item) => item.id === waliId);
    if (!w) return;
    setForm((prev) => ({
      ...prev,
      waliKelas: w.nama,
      waliEmail: w.status === 'Aktif' ? w.email : '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        namaArab: form.namaArab.trim() || autoToArabic(form.nama, 'kelas'),
      };
      if (editing) {
        await updateKelasWithSync(editing.id, payload, santriList);
        onNotify(`Kelas ${form.nama} berhasil diperbarui beserta daftar mata pelajarannya.`);
      } else {
        await createKelas(payload);
        onNotify(`Kelas ${form.nama} berhasil ditambahkan (${form.mapelIds.length} mapel)!`);
      }
      setModalOpen(false);
    } catch {
      onNotify('Gagal menyimpan data kelas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMapelConfig = async () => {
    if (!mapelModalKelas) return;
    setSaving(true);
    try {
      await updateKelasMapelIds(mapelModalKelas.id, mapelModalSelectedIds);
      onNotify(
        `Mata pelajaran kelas ${mapelModalKelas.nama} diperbarui (${mapelModalSelectedIds.length} mapel).`
      );
      setMapelModalKelas(null);
    } catch {
      onNotify('Gagal menyimpan daftar mata pelajaran kelas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const countSantri = santriList.filter((s) => s.kelasId === deleteTarget.id).length;
    if (countSantri > 0) {
      onNotify(
        `Kelas ${deleteTarget.nama} masih memiliki ${countSantri} santri. Hapus/pindahkan santri terlebih dahulu.`,
        'error'
      );
      setDeleteTarget(null);
      return;
    }

    setSaving(true);
    try {
      await deleteKelas(deleteTarget.id);
      onNotify(`Kelas ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch {
      onNotify('Gagal menghapus kelas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6 pb-24 lg:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Kelola Data Kelas / Marhalah</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur marhalah, wali kelas, dan kurikulum mata pelajaran yang berbeda-beda untuk tiap
            kelas.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 self-start sm:self-auto transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kelas</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[760px]">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[11px] font-bold">
            <tr>
              <th className="p-3.5">Nama Kelas (Indonesia)</th>
              <th className="p-3.5">Nama Arab</th>
              <th className="p-3.5">Wali Kelas</th>
              <th className="p-3.5">Kurikulum Mapel</th>
              <th className="p-3.5 text-center">Santri</th>
              <th className="p-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {kelasList.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  Belum ada data kelas. Klik &ldquo;Tambah Kelas&rdquo; untuk membuat kelas baru.
                </td>
              </tr>
            ) : (
              kelasList.map((k) => {
                const count = santriList.filter((s) => s.kelasId === k.id).length;
                const classMapel = getMapelForClass(k, orderedMapel);
                return (
                  <tr key={k.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-bold text-slate-800">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 inline-flex items-center justify-center shrink-0">
                          <Building className="w-4 h-4" />
                        </span>
                        <div>
                          <p>{k.nama}</p>
                          {k.waliEmail && (
                            <p className="font-mono text-[10px] font-normal text-slate-400">
                              {k.waliEmail}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-amiri text-emerald-700 text-base" dir="rtl">
                      {k.namaArab}
                    </td>
                    <td className="p-3.5 text-slate-700">
                      <p className="font-semibold text-slate-800">{k.waliKelas || '-'}</p>
                      {k.waliKelas && (
                        <p className="font-amiri text-sm font-bold text-emerald-700 leading-tight" dir="rtl">
                          {autoToArabic(k.waliKelas, 'name')}
                        </p>
                      )}
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() => openMapelConfig(k)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] rounded-lg transition-colors"
                      >
                        <BookMarked className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{classMapel.length} Mapel</span>
                        <span className="text-emerald-600/80 font-semibold">· Atur</span>
                      </button>
                    </td>
                    <td className="p-3.5 text-center font-bold tabular-nums text-slate-700">
                      {count}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(k)}
                          title="Edit Kelas"
                          className="p-2 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(k)}
                          title="Hapus Kelas"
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

      {/* Add / Edit Kelas Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {editing ? 'Edit Data Kelas' : 'Tambah Kelas Baru'}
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
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Kelas (Indonesia)
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.nama}
                  onChange={(e) => handleNamaChange(e.target.value)}
                  placeholder="Contoh: Al-Awwal Al-Ula B"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Kelas (Arab — Otomatis)
                </label>
                <ArabicInput
                  required
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.namaArab}
                  onValueChange={(val) => setForm((prev) => ({ ...prev, namaArab: val }))}
                  sourceText={form.nama}
                  arabicContext="kelas"
                  placeholder="الاول الاولى ب"
                />
              </div>

              {waliList.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pilih dari Daftar Wali Kelas (Opsional)
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => handleSelectWaliPreset(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">-- Isi otomatis dari direktori wali --</option>
                    {waliList.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nama} ({w.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Wali Kelas</label>
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.namaMax}
                    value={form.waliKelas}
                    onChange={(e) => setForm({ ...form, waliKelas: e.target.value })}
                    placeholder="Contoh: Ust. Ahmad, S.Pd"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                  />
                  {form.waliKelas.trim() && (
                    <p
                      dir="rtl"
                      className="mt-1 font-amiri text-sm font-bold text-emerald-700 text-right"
                    >
                      {autoToArabic(form.waliKelas, 'name')}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Email Google Wali Kelas
                  </label>
                  <input
                    type="email"
                    maxLength={SCHEMA_LIMITS.emailMax}
                    value={form.waliEmail}
                    onChange={(e) => setForm({ ...form, waliEmail: e.target.value })}
                    placeholder="ustadz@gmail.com"
                    className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Pilih Mata Pelajaran untuk Kelas Ini */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <label className="font-bold text-slate-800">
                    Mata Pelajaran Kelas Ini ({form.mapelIds.length}/{orderedMapel.length})
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, mapelIds: orderedMapel.map((m) => m.id) }))
                      }
                      className="text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      Pilih Semua
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, mapelIds: [] }))}
                      className="text-[11px] font-bold text-slate-500 hover:text-rose-600"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>
                <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl p-2.5 bg-slate-50/50 space-y-2">
                  {orderedMapel.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-2">
                      Belum ada master mata pelajaran.
                    </p>
                  ) : (
                    KATEGORI_GROUPS.map((grp) => {
                      const items = orderedMapel.filter((m) => m.kategori === grp.kode);
                      if (items.length === 0) return null;
                      return (
                        <div key={grp.kode} className="space-y-1">
                          <p className="text-[10px] font-bold text-emerald-800 px-1">{grp.label}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                            {items.map((m) => {
                              const checked = form.mapelIds.includes(m.id);
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => toggleFormMapel(m.id)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                                    checked
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {checked ? (
                                    <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  ) : (
                                    <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  )}
                                  <span className="truncate font-semibold flex-1">{m.nama}</span>
                                  <span className="font-amiri text-xs text-emerald-700 shrink-0">
                                    {m.namaArab}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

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
                  {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Kelas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Khusus Atur Mata Pelajaran per Kelas */}
      {mapelModalKelas && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Atur Mata Pelajaran · {mapelModalKelas.nama}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Centang mata pelajaran yang diajarkan &amp; dicetak pada rapot kelas ini (
                  <strong className="text-emerald-700 tabular-nums">
                    {mapelModalSelectedIds.length}
                  </strong>{' '}
                  dipilih).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapelModalKelas(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between text-xs">
              <span className="font-amiri text-base font-bold text-emerald-700">
                {mapelModalKelas.namaArab}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMapelModalSelectedIds(orderedMapel.map((m) => m.id))}
                  className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg transition-colors"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={() => setMapelModalSelectedIds([])}
                  className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 font-bold rounded-lg transition-colors"
                >
                  Kosongkan
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
              {orderedMapel.length === 0 ? (
                <p className="text-center text-slate-500 py-6">
                  Belum ada mata pelajaran. Tambahkan terlebih dahulu di menu Mata Pelajaran.
                </p>
              ) : (
                KATEGORI_GROUPS.map((grp) => {
                  const items = orderedMapel.filter((m) => m.kategori === grp.kode);
                  if (items.length === 0) return null;
                  return (
                    <div key={grp.kode} className="space-y-1.5">
                      <p className="text-[11px] font-bold text-emerald-800">{grp.label}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {items.map((m) => {
                          const checked = mapelModalSelectedIds.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => toggleConfigMapel(m.id)}
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
                                checked
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                {checked ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                                )}
                                <span className="font-bold truncate">{m.nama}</span>
                              </span>
                              <span className="font-amiri text-sm text-emerald-700 shrink-0">
                                {m.namaArab}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setMapelModalKelas(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveMapelConfig()}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl"
              >
                {saving ? 'Menyimpan...' : 'Simpan Kurikulum Kelas'}
              </button>
            </div>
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
              <h3 className="font-bold text-slate-900 text-base">Hapus Kelas?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Kelas <strong>{deleteTarget.nama}</strong> akan dihapus dari sistem.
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
