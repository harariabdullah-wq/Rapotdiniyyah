import { Printer, Save, Search, Trash2, Upload, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { updateSantriBiodata } from '../../services/firestoreService';
import type { JenisKelamin, Santri, SantriStatus } from '../../types';
import { SCHEMA_LIMITS } from '../../types';
import { autoToArabic } from '../../utils/arabicAuto';
import { compressImageFile } from '../../utils/rapot';
import { ArabicInput } from '../ArabicInput';

interface BiodataViewProps {
  santriList: Santri[];
  selectedClassId: string;
  selectedSantriId: string;
  onSelectSantri: (id: string) => void;
  onOpenAddSantri: () => void;
  onPrintBiodata: (santriId: string) => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function BiodataView({
  santriList,
  selectedClassId,
  selectedSantriId,
  onSelectSantri,
  onOpenAddSantri,
  onPrintBiodata,
  onNotify,
}: BiodataViewProps) {
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleSantri = useMemo(() => {
    const base =
      selectedClassId === 'ALL'
        ? santriList
        : santriList.filter((s) => s.kelasId === selectedClassId);
    const q = search.trim().toLowerCase();
    const filtered = q
      ? base.filter((s) => s.nama.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q))
      : base;
    return [...filtered].sort((a, b) => a.nama.localeCompare(b.nama));
  }, [santriList, selectedClassId, search]);

  const currentSantri =
    santriList.find((s) => s.id === selectedSantriId) || visibleSantri[0] || santriList[0];

  const [form, setForm] = useState({
    nis: '',
    nisn: '',
    nik: '',
    nama: '',
    namaArab: '',
    tmptLahir: '',
    tglLahir: '',
    jk: 'Laki-laki' as JenisKelamin,
    anakKe: 1,
    tglDiterima: '',
    status: 'Aktif' as SantriStatus,
    alamat: '',
    namaAyah: '',
    kerjaAyah: '',
    namaIbu: '',
    kerjaIbu: '',
    namaWali: '-',
    noHp: '',
    alamatOrtu: '',
    foto: '',
  });

  useEffect(() => {
    if (!currentSantri) return;
    setForm({
      nis: currentSantri.nis || '',
      nisn: currentSantri.nisn || '',
      nik: currentSantri.nik || '',
      nama: currentSantri.nama || '',
      namaArab: currentSantri.namaArab || '',
      tmptLahir: currentSantri.tmptLahir || '',
      tglLahir: currentSantri.tglLahir || '',
      jk: currentSantri.jk || 'Laki-laki',
      anakKe: currentSantri.anakKe ?? 1,
      tglDiterima: currentSantri.tglDiterima || '',
      status: currentSantri.status || 'Aktif',
      alamat: currentSantri.alamat || '',
      namaAyah: currentSantri.namaAyah || '',
      kerjaAyah: currentSantri.kerjaAyah || '',
      namaIbu: currentSantri.namaIbu || '',
      kerjaIbu: currentSantri.kerjaIbu || '',
      namaWali: currentSantri.namaWali || '-',
      noHp: currentSantri.noHp || '',
      alamatOrtu: currentSantri.alamatOrtu || '',
      foto: currentSantri.foto || '',
    });
  }, [currentSantri]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 300, 400, 'image/jpeg', 0.8);
      setForm((prev) => ({ ...prev, foto: compressed }));
      onNotify('Pasfoto siap disimpan. Klik "Simpan Perubahan Biodata".', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses pasfoto.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSantri) return;
    setSaving(true);
    try {
      await updateSantriBiodata(currentSantri.id, {
        ...form,
        alamatOrtu: form.alamatOrtu || form.alamat,
      });
      onNotify(`Biodata ${form.nama.toUpperCase()} berhasil disimpan!`);
    } catch {
      onNotify('Gagal menyimpan perubahan biodata.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!currentSantri) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">Belum Ada Data Santri</p>
          <p className="text-xs text-slate-500">
            Tambahkan santri terlebih dahulu untuk mengelola biodata dan mencetak lembar identitas.
          </p>
          <button
            type="button"
            onClick={onOpenAddSantri}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
          >
            Tambah Santri Baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 space-y-4 pb-24 lg:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Biodata Santri</h2>
          <p className="text-xs text-slate-500">
            Kelola identitas lengkap santri, orang tua/wali, pasfoto 3×4, dan cetak lembar biodata.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddSantri}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-emerald-600" />
            <span>Santri Baru</span>
          </button>
          <button
            type="button"
            onClick={() => onPrintBiodata(currentSantri.id)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Biodata</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Panel Kiri: Daftar Santri */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Daftar Santri ({visibleSantri.length})
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari santri..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
            {visibleSantri.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSantri(s.id)}
                className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center gap-3 ${
                  s.id === currentSantri.id
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-slate-50/50 border-transparent hover:bg-slate-100'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                  {s.foto ? (
                    <img
                      src={s.foto}
                      alt={s.nama}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    s.nama.charAt(0)
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 truncate">{s.nama}</p>
                  <p className="text-[11px] text-slate-500 font-mono tabular-nums">NIS {s.nis}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Panel Kanan: Form Detail Biodata */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-5"
        >
          {/* Header Foto & Ringkasan */}
          <div className="flex flex-col sm:flex-row items-center gap-4 pb-4 border-b border-slate-100">
            <div className="w-24 h-30 rounded-2xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center overflow-hidden shrink-0">
              {form.foto ? (
                <img
                  src={form.foto}
                  alt={`Pasfoto ${form.nama}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] text-slate-400 text-center px-2">
                  Pasfoto
                  <br />
                  3×4
                </span>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h3 className="font-bold text-base text-slate-900">{form.nama || currentSantri.nama}</h3>
              <p className="font-amiri text-emerald-700 text-base">{form.namaArab || '-'}</p>
              <div className="mt-2.5 flex flex-wrap justify-center sm:justify-start gap-2">
                <label className="cursor-pointer px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Pasfoto</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handlePhotoUpload(e)}
                  />
                </label>
                {form.foto && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, foto: '' }))}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Data Pribadi */}
          <div>
            <h4 className="text-xs font-bold text-emerald-700 mb-3">A. Identitas Pribadi Santri</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Nomor Daftar Qaid (NIS)
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.nisMax}
                  value={form.nis}
                  onChange={(e) => setForm({ ...form, nis: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">NISN</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.nisMax}
                  value={form.nisn}
                  onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Nama Lengkap (Indonesia)
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.nama}
                  onChange={(e) => {
                    const nextNama = e.target.value;
                    setForm((prev) => {
                      const prevAuto = prev.nama ? autoToArabic(prev.nama, 'name') : '';
                      const shouldAutoSync = !prev.namaArab || prev.namaArab === prevAuto;
                      return {
                        ...prev,
                        nama: nextNama,
                        namaArab: shouldAutoSync
                          ? autoToArabic(nextNama, 'name').slice(0, SCHEMA_LIMITS.namaMax)
                          : prev.namaArab,
                      };
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Nama Lengkap (Arab — Otomatis)
                </label>
                <ArabicInput
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.namaArab}
                  onValueChange={(val) => setForm((prev) => ({ ...prev, namaArab: val }))}
                  sourceText={form.nama}
                  arabicContext="name"
                  placeholder="أحمد فوزي"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">NIK</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.nisMax}
                  value={form.nik}
                  onChange={(e) => setForm({ ...form, nik: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Anak Ke</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={form.anakKe}
                  onChange={(e) => setForm({ ...form, anakKe: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tempat Lahir</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.tmptLahirMax}
                  value={form.tmptLahir}
                  onChange={(e) => setForm({ ...form, tmptLahir: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tanggal Lahir</label>
                <input
                  type="date"
                  value={form.tglLahir}
                  onChange={(e) => setForm({ ...form, tglLahir: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Jenis Kelamin</label>
                <select
                  value={form.jk}
                  onChange={(e) => setForm({ ...form, jk: e.target.value as JenisKelamin })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tanggal Diterima</label>
                <input
                  type="date"
                  value={form.tglDiterima}
                  onChange={(e) => setForm({ ...form, tglDiterima: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Alamat Santri</label>
                <textarea
                  rows={2}
                  maxLength={SCHEMA_LIMITS.alamatMax}
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Data Orang Tua / Wali */}
          <div>
            <h4 className="text-xs font-bold text-emerald-700 mb-3">
              B. Identitas Orang Tua / Wali
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Nama Ayah</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.namaAyah}
                  onChange={(e) => setForm({ ...form, namaAyah: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Pekerjaan Ayah</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.kerjaMax}
                  value={form.kerjaAyah}
                  onChange={(e) => setForm({ ...form, kerjaAyah: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Nama Ibu</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.namaIbu}
                  onChange={(e) => setForm({ ...form, namaIbu: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Pekerjaan Ibu</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.kerjaMax}
                  value={form.kerjaIbu}
                  onChange={(e) => setForm({ ...form, kerjaIbu: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Nama Wali (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.namaMax}
                  value={form.namaWali}
                  onChange={(e) => setForm({ ...form, namaWali: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  No. Telepon / WhatsApp
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.noHpMax}
                  value={form.noHp}
                  onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl transition-colors inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan Biodata'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
