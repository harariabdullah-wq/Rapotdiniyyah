import { Building2, FileText, PenTool, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_MADRASAH, saveMadrasahProfile } from '../../services/firestoreService';
import type { MadrasahProfile } from '../../types';
import { SCHEMA_LIMITS } from '../../types';
import { autoToArabic } from '../../utils/arabicAuto';
import { compressImageFile } from '../../utils/rapot';
import { ArabicInput } from '../ArabicInput';
import { DefaultAttahiyyahEmblem } from '../RapotSheet';

interface PengaturanViewProps {
  madrasah: MadrasahProfile;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type SettingsTab = 'profil' | 'kop';

export function PengaturanView({ madrasah, onNotify }: PengaturanViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<SettingsTab>('profil');
  const [form, setForm] = useState<MadrasahProfile>(madrasah);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingTtd, setUploadingTtd] = useState(false);

  useEffect(() => {
    setForm(madrasah);
  }, [madrasah]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const compressed = await compressImageFile(file, 260, 260, 'image/png', 0.9);
      const nextProfile: MadrasahProfile = { ...form, logoUrl: compressed };
      setForm(nextProfile);
      await saveMadrasahProfile(nextProfile);
      onNotify('Logo kop madrasah berhasil diunggah & disimpan!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses file logo.', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleResetLogo = async () => {
    setUploadingLogo(true);
    try {
      const nextProfile: MadrasahProfile = { ...form, logoUrl: '' };
      setForm(nextProfile);
      await saveMadrasahProfile(nextProfile);
      onNotify('Logo dikembalikan ke emblem default.', 'info');
    } catch {
      onNotify('Gagal mengatur ulang logo.', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleTtdKepalaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingTtd(true);
    try {
      const compressed = await compressImageFile(file, 420, 200, 'image/png', 0.9);
      const nextProfile: MadrasahProfile = { ...form, ttdKepalaUrl: compressed };
      setForm(nextProfile);
      await saveMadrasahProfile(nextProfile);
      onNotify('Tanda tangan Kepala Madrasah berhasil diunggah & disimpan!');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal mengunggah tanda tangan Kepala Madrasah.',
        'error'
      );
    } finally {
      setUploadingTtd(false);
    }
  };

  const handleRemoveTtdKepala = async () => {
    setUploadingTtd(true);
    try {
      const nextProfile: MadrasahProfile = { ...form, ttdKepalaUrl: '' };
      setForm(nextProfile);
      await saveMadrasahProfile(nextProfile);
      onNotify('Tanda tangan Kepala Madrasah berhasil dihapus.', 'info');
    } catch {
      onNotify('Gagal menghapus tanda tangan Kepala Madrasah.', 'error');
    } finally {
      setUploadingTtd(false);
    }
  };

  const handleResetKopDefault = () => {
    setForm((prev) => ({
      ...prev,
      kopBaris1: DEFAULT_MADRASAH.kopBaris1,
      kopBaris2: DEFAULT_MADRASAH.kopBaris2,
      alamat: DEFAULT_MADRASAH.alamat,
      judulRapot: DEFAULT_MADRASAH.judulRapot,
    }));
    onNotify('Teks kop diisi ulang ke bawaan. Klik "Simpan Kop Rapot" untuk menerapkan.', 'info');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveMadrasahProfile(form);
      onNotify(
        activeSubTab === 'kop'
          ? 'Kop rapot & judul lembar nilai berhasil disimpan!'
          : 'Pengaturan lembaga & penandatangan berhasil disimpan!'
      );
    } catch {
      onNotify('Gagal menyimpan pengaturan madrasah.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl space-y-5 pb-24 lg:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Pengaturan Lembaga Madrasah</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola profil lembaga, tanda tangan Kepala Madrasah, dan tata letak kop rapot.
          </p>
        </div>

        {/* Sub-Menu Tabs inside Settings */}
        <div className="inline-flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/80 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveSubTab('profil')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeSubTab === 'profil'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Profil & TTD</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('kop')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeSubTab === 'kop'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Edit Kop Rapot</span>
          </button>
        </div>
      </div>

      {/* TAB 1: PROFIL LEMBAGA & TTD KEPALA MADRASAH */}
      {activeSubTab === 'profil' && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-white rounded-2xl p-6 border border-slate-200/80 space-y-5 text-xs"
        >
          {/* Tanda Tangan Kepala Madrasah */}
          <div className="flex flex-col sm:flex-row items-center gap-4 pb-5 border-b border-slate-100">
            <div className="w-40 h-20 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-2 shrink-0">
              {form.ttdKepalaUrl ? (
                <img
                  src={form.ttdKepalaUrl}
                  alt="Tanda Tangan Kepala Madrasah"
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 gap-1">
                  <PenTool className="w-5 h-5" />
                  <span className="text-[10px] font-semibold">Belum ada TTD</span>
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h3 className="font-bold text-sm text-slate-800">Tanda Tangan Kepala Madrasah</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Unggah scan/foto tanda tangan Kepala Madrasah (format PNG transparan disarankan).
                Otomatis tampil di bagian penandatangan rapot dan biodata santri.
              </p>
              <div className="mt-2.5 flex flex-wrap justify-center sm:justify-start gap-2">
                <label
                  className={`cursor-pointer px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors ${
                    uploadingTtd ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {uploadingTtd
                      ? 'Menyimpan...'
                      : form.ttdKepalaUrl
                        ? 'Ganti TTD Kepala'
                        : 'Unggah TTD Kepala'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingTtd}
                    className="hidden"
                    onChange={(e) => void handleTtdKepalaUpload(e)}
                  />
                </label>
                {form.ttdKepalaUrl && (
                  <button
                    type="button"
                    disabled={uploadingTtd}
                    onClick={() => void handleRemoveTtdKepala()}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus TTD</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Nama Madrasah</label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.namaMadrasahMax}
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nama Kepala (Indonesia)
              </label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.namaMadrasahMax}
                value={form.kepalaIndo}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setForm((prev) => {
                    const prevAuto = prev.kepalaIndo ? autoToArabic(prev.kepalaIndo, 'name') : '';
                    const shouldAutoSync = !prev.kepala || prev.kepala === prevAuto;
                    return {
                      ...prev,
                      kepalaIndo: nextVal,
                      kepala: shouldAutoSync
                        ? autoToArabic(nextVal, 'name').slice(0, SCHEMA_LIMITS.namaMadrasahMax)
                        : prev.kepala,
                    };
                  });
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Nama Kepala (Arab — Otomatis)
              </label>
              <ArabicInput
                required
                maxLength={SCHEMA_LIMITS.namaMadrasahMax}
                value={form.kepala}
                onValueChange={(val) => setForm((prev) => ({ ...prev, kepala: val }))}
                sourceText={form.kepalaIndo}
                arabicContext="name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tahun Ajaran</label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.tahunAjaranMax}
                value={form.tahunAjaran}
                onChange={(e) => setForm({ ...form, tahunAjaran: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Semester</label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.semesterMax}
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tanggal Rapot (Indonesia)
              </label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.tglRapotMax}
                value={form.tglRapot}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setForm((prev) => {
                    const prevAuto = prev.tglRapot ? autoToArabic(prev.tglRapot, 'date') : '';
                    const shouldAutoSync = !prev.tglRapotArab || prev.tglRapotArab === prevAuto;
                    return {
                      ...prev,
                      tglRapot: nextVal,
                      tglRapotArab: shouldAutoSync
                        ? autoToArabic(nextVal, 'date').slice(0, SCHEMA_LIMITS.tglRapotMax)
                        : prev.tglRapotArab,
                    };
                  });
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tanggal Rapot (Arab — Otomatis)
              </label>
              <ArabicInput
                required
                maxLength={SCHEMA_LIMITS.tglRapotMax}
                value={form.tglRapotArab}
                onValueChange={(val) => setForm((prev) => ({ ...prev, tglRapotArab: val }))}
                sourceText={form.tglRapot}
                arabicContext="date"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl inline-flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: EDIT KOP RAPOT + LIVE PREVIEW */}
      {activeSubTab === 'kop' && (
        <div className="space-y-5">
          {/* Live Preview Kop Rapot */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-700">Pratinjau Langsung Kop Rapot</p>
              <span className="text-[11px] font-medium text-slate-400">
                Font Traditional Arabic · Sinkron ke Cetak Rapot & Biodata
              </span>
            </div>

            <div className="bg-white border border-slate-300 rounded-xl px-6 py-4 text-black overflow-x-auto">
              <div className="min-w-[500px]">
                <div className="relative border-b-2 border-black pb-2 mb-2.5">
                  <div className="absolute left-0 top-0 w-14 h-14 flex items-center justify-center">
                    {form.logoUrl ? (
                      <img
                        src={form.logoUrl}
                        alt={`Logo ${form.nama}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <DefaultAttahiyyahEmblem className="w-full h-full" />
                    )}
                  </div>
                  <div className="text-center px-14">
                    <p dir="rtl" className="font-amiri font-bold text-[22px] leading-tight">
                      {form.kopBaris1 || DEFAULT_MADRASAH.kopBaris1}
                    </p>
                    <p dir="rtl" className="font-amiri font-bold text-[26px] leading-tight">
                      {form.kopBaris2 || DEFAULT_MADRASAH.kopBaris2}
                    </p>
                    <p className="text-[11px] text-slate-900 font-sans">
                      Alamat : {form.alamat || '-'}
                    </p>
                  </div>
                </div>
                <p
                  dir="rtl"
                  className="text-center font-amiri font-bold text-[24px] tracking-wide leading-none"
                >
                  {form.judulRapot || DEFAULT_MADRASAH.judulRapot}
                </p>
              </div>
            </div>
          </div>

          {/* Form Editor Kop Rapot */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-white rounded-2xl p-6 border border-slate-200/80 space-y-5 text-xs"
          >
            {/* Logo Kustom Kop Rapot */}
            <div className="flex flex-col sm:flex-row items-center gap-4 pb-5 border-b border-slate-100">
              <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-2 shrink-0">
                {form.logoUrl ? (
                  <img
                    src={form.logoUrl}
                    alt="Logo Madrasah"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <DefaultAttahiyyahEmblem className="w-14 h-14" />
                )}
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className="font-bold text-sm text-slate-800">Logo Kustom Kop Rapot</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Unggah logo resmi madrasah (PNG transparan disarankan). Otomatis tampil di sisi
                  kiri kop rapot F4/A4 dan lembar biodata.
                </p>
                <div className="mt-2.5 flex flex-wrap justify-center sm:justify-start gap-2">
                  <label
                    className={`cursor-pointer px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors ${
                      uploadingLogo ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingLogo ? 'Menyimpan...' : 'Unggah Logo Madrasah'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingLogo}
                      className="hidden"
                      onChange={(e) => void handleLogoUpload(e)}
                    />
                  </label>
                  {form.logoUrl && (
                    <button
                      type="button"
                      disabled={uploadingLogo}
                      onClick={() => void handleResetLogo()}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Gunakan Emblem Default</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Teks Kop Baris 1 (Atas — Otomatis Arab)
              </label>
              <ArabicInput
                required
                showSyncButton={false}
                maxLength={SCHEMA_LIMITS.kopBarisMax}
                value={form.kopBaris1}
                onValueChange={(val) => setForm((prev) => ({ ...prev, kopBaris1: val }))}
                placeholder="تربية المعلمين والمعلمات الاسلامية معهد التحية الاسلامية"
                className="text-lg"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Teks Kop Baris 2 (Nama Madrasah — Otomatis Arab)
              </label>
              <ArabicInput
                required
                showSyncButton={false}
                maxLength={SCHEMA_LIMITS.kopBarisMax}
                value={form.kopBaris2}
                onValueChange={(val) => setForm((prev) => ({ ...prev, kopBaris2: val }))}
                placeholder="المدرسة الدينية التحية"
                className="text-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Alamat Lengkap Kop</label>
              <textarea
                rows={2}
                required
                maxLength={SCHEMA_LIMITS.alamatMax}
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Judul Lembar Rapot (Bawah Garis Kop — Otomatis Arab)
              </label>
              <ArabicInput
                required
                showSyncButton={false}
                maxLength={SCHEMA_LIMITS.judulRapotMax}
                value={form.judulRapot}
                onValueChange={(val) => setForm((prev) => ({ ...prev, judulRapot: val }))}
                placeholder="كشف الدرجات"
                className="text-xl"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Ketik huruf Latin atau Arab langsung di kotak di atas — huruf otomatis dikonversi ke
                tulisan Arab.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleResetKopDefault}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Teks Bawaan</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Kop Rapot'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
