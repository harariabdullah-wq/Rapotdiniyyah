import {
  Building,
  CheckCircle2,
  Edit2,
  Trash2,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  deleteWaliKelasWithSync,
  saveWaliKelasWithSync,
  updateWaliTtd,
} from '../../services/firestoreService';
import type { Kelas, Santri, WaliKelas, WaliStatus } from '../../types';
import { SCHEMA_LIMITS } from '../../types';
import { autoToArabic } from '../../utils/arabicAuto';
import { compressImageFile } from '../../utils/rapot';

interface WaliKelasViewProps {
  waliList: WaliKelas[];
  kelasList: Kelas[];
  santriList: Santri[];
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function WaliKelasView({
  waliList,
  kelasList,
  santriList,
  onNotify,
}: WaliKelasViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WaliKelas | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WaliKelas | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    nama: '',
    email: '',
    kelasId: '',
    noHp: '',
    status: 'Aktif' as WaliStatus,
    ttdUrl: '',
  });

  const openAdd = () => {
    setEditing(null);
    setForm({ nama: '', email: '', kelasId: '', noHp: '', status: 'Aktif', ttdUrl: '' });
    setModalOpen(true);
  };

  const openEdit = (w: WaliKelas) => {
    setEditing(w);
    setForm({
      nama: w.nama,
      email: w.email,
      kelasId: w.kelasId,
      noHp: w.noHp,
      status: w.status,
      ttdUrl: w.ttdUrl,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = form.email.trim().toLowerCase();
    const duplicate = waliList.find(
      (w) => w.email.toLowerCase() === normalizedEmail && w.id !== editing?.id
    );
    if (duplicate) {
      onNotify('Email Google tersebut sudah dipakai wali kelas lain.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveWaliKelasWithSync(
        editing?.id || null,
        {
          nama: form.nama,
          email: normalizedEmail,
          kelasId: form.kelasId,
          noHp: form.noHp,
          status: form.status,
          ttdUrl: form.ttdUrl,
        },
        editing,
        kelasList,
        santriList
      );
      onNotify(
        editing
          ? 'Data wali kelas & izin kelas binaan berhasil diperbarui!'
          : 'Wali kelas baru berhasil ditambahkan!'
      );
      setModalOpen(false);
    } catch {
      onNotify('Gagal menyimpan data wali kelas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTtdUpload = async (e: React.ChangeEvent<HTMLInputElement>, wali: WaliKelas) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 420, 200, 'image/png', 0.9);
      await updateWaliTtd(wali.id, compressed);
      onNotify(`Tanda tangan ${wali.nama} berhasil diunggah!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah tanda tangan.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteWaliKelasWithSync(deleteTarget, kelasList, santriList);
      onNotify(`Wali kelas ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch {
      onNotify('Gagal menghapus wali kelas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const aktifCount = waliList.filter((w) => w.status === 'Aktif').length;
  const assignedCount = waliList.filter((w) => Boolean(w.kelasId)).length;

  return (
    <div className="p-6 space-y-6 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Pengaturan Wali Kelas (Mudarris Khususi)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftarkan alamat email Google Wali Kelas, tetapkan kelas binaan, dan unggah tanda tangan
            digital untuk rapot.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 self-start sm:self-auto transition-colors whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Wali Kelas</span>
        </button>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <UserCog className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Wali Kelas</p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">{waliList.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Akun Aktif</p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">{aktifCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Ditugaskan Kelas</p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">
              {assignedCount} / {kelasList.length}
            </p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[720px]">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[11px] font-bold">
            <tr>
              <th className="p-3.5">Nama Wali Kelas</th>
              <th className="p-3.5">Kelas Binaan</th>
              <th className="p-3.5">Email Login Google</th>
              <th className="p-3.5 text-center">Tanda Tangan</th>
              <th className="p-3.5 text-center">Status</th>
              <th className="p-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {waliList.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  Belum ada data wali kelas. Klik &ldquo;Tambah Wali Kelas&rdquo; untuk memulai.
                </td>
              </tr>
            ) : (
              waliList.map((w) => {
                const k = kelasList.find((item) => item.id === w.kelasId);
                return (
                  <tr key={w.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {w.nama.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{w.nama}</p>
                          <p className="font-amiri text-sm font-bold text-emerald-700 leading-tight" dir="rtl">
                            {autoToArabic(w.nama, 'name')}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {w.noHp || 'Belum ada No. HP'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      {k ? (
                        <div>
                          <p className="font-bold text-slate-800">{k.nama}</p>
                          <p className="font-amiri text-emerald-700 text-sm leading-tight">
                            {k.namaArab}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Belum ditugaskan</span>
                      )}
                    </td>
                    <td className="p-3.5 font-mono text-xs font-semibold text-emerald-700">
                      {w.email}
                    </td>
                    <td className="p-3.5 text-center">
                      <label className="inline-flex flex-col items-center cursor-pointer group">
                        {w.ttdUrl ? (
                          <>
                            <img
                              src={w.ttdUrl}
                              alt={`TTD ${w.nama}`}
                              referrerPolicy="no-referrer"
                              className="h-8 max-w-[90px] object-contain border border-slate-200 rounded bg-white p-0.5 mb-1"
                            />
                            <span className="text-[11px] text-emerald-700 font-bold group-hover:underline">
                              Ganti TTD
                            </span>
                          </>
                        ) : (
                          <span className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 rounded-lg text-[11px] font-bold transition-colors">
                            Upload TTD
                          </span>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handleTtdUpload(e, w)}
                        />
                      </label>
                    </td>
                    <td className="p-3.5 text-center">
                      <span
                        className={`text-xs font-bold ${
                          w.status === 'Nonaktif' ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {w.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(w)}
                          title="Edit Wali Kelas"
                          className="p-2 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(w)}
                          title="Hapus Wali Kelas"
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
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-slate-900 text-base">
                {editing ? 'Edit Data Wali Kelas' : 'Tambah Wali Kelas Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Lengkap & Gelar
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Contoh: Irza Syauqi, S.Pd"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
                {form.nama.trim() && (
                  <p className="mt-1.5 text-[11px] text-slate-500 flex items-center justify-between bg-emerald-50/60 border border-emerald-100 rounded-lg px-2.5 py-1">
                    <span>Otomatis Arab di Rapot:</span>
                    <span dir="rtl" className="font-amiri text-base font-bold text-emerald-800">
                      {autoToArabic(form.nama, 'name')}
                    </span>
                  </p>
                )}
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Email Google (Untuk Login)
                </label>
                <input
                  type="email"
                  required
                  maxLength={SCHEMA_LIMITS.emailMax}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="ustadz@gmail.com"
                  className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kelas Binaan</label>
                  <select
                    value={form.kelasId}
                    onChange={(e) => setForm({ ...form, kelasId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">-- Belum Ditugaskan --</option>
                    {kelasList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status Akun</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as WaliStatus })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">No. HP / WhatsApp</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.noHpMax}
                  value={form.noHp}
                  onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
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
                  {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Wali Kelas'}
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
              <h3 className="font-bold text-slate-900 text-base">Hapus Wali Kelas?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Akun <strong>{deleteTarget.nama}</strong> ({deleteTarget.email}) akan dicabut
                aksesnya dari sistem.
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
