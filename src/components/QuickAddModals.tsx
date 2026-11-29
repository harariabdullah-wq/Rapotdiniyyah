import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createKelas, createSantri } from '../services/firestoreService';
import type { JenisKelamin, Kelas, Mapel } from '../types';
import { SCHEMA_LIMITS } from '../types';
import { autoToArabic } from '../utils/arabicAuto';
import { getMapelForClass } from '../utils/rapot';
import { ArabicInput } from './ArabicInput';

interface AddSantriModalProps {
  open: boolean;
  onClose: () => void;
  kelasList: Kelas[];
  defaultKelasId: string;
  mapelList: Mapel[];
  onCreated: (santriId: string) => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function AddSantriModal({
  open,
  onClose,
  kelasList,
  defaultKelasId,
  mapelList,
  onCreated,
  onNotify,
}: AddSantriModalProps) {
  const [nis, setNis] = useState('');
  const [nama, setNama] = useState('');
  const [namaArab, setNamaArab] = useState('');
  const [jk, setJk] = useState<JenisKelamin>('Laki-laki');
  const [kelasId, setKelasId] = useState(defaultKelasId);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNis('');
      setNama('');
      setNamaArab('');
      setJk('Laki-laki');
      setKelasId(defaultKelasId !== 'ALL' && defaultKelasId ? defaultKelasId : kelasList[0]?.id || '');
    }
  }, [open, defaultKelasId, kelasList]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClass = kelasList.find((k) => k.id === kelasId);
    if (!targetClass) {
      onNotify('Buat atau pilih kelas terlebih dahulu sebelum menambahkan santri.', 'error');
      return;
    }

    setSaving(true);
    try {
      const classMapel = getMapelForClass(targetClass, mapelList);
      const id = await createSantri({
        nis,
        nama,
        namaArab: namaArab.trim() || autoToArabic(nama, 'name'),
        jk,
        kelasId: targetClass.id,
        waliEmail: targetClass.waliEmail,
        mapelList: classMapel,
      });
      onNotify(`Santri ${nama.toUpperCase()} berhasil ditambahkan!`);
      onCreated(id);
      onClose();
    } catch {
      onNotify('Gagal menambahkan santri baru.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <h3 className="font-bold text-slate-900 text-base">Tambah Santri Baru</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Kelas / Marhalah</label>
            <select
              required
              value={kelasId}
              onChange={(e) => setKelasId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {kelasList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nomor Qaid / NIS</label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.nisMax}
              value={nis}
              onChange={(e) => setNis(e.target.value)}
              placeholder="Contoh: 202507003"
              className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.namaMax}
              value={nama}
              onChange={(e) => {
                const nextNama = e.target.value;
                const prevAuto = nama ? autoToArabic(nama, 'name') : '';
                setNama(nextNama);
                if (!namaArab || namaArab === prevAuto) {
                  setNamaArab(autoToArabic(nextNama, 'name').slice(0, SCHEMA_LIMITS.namaMax));
                }
              }}
              placeholder="Contoh: AHMAD FAUZI"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Nama Arab (Otomatis)
            </label>
            <ArabicInput
              maxLength={SCHEMA_LIMITS.namaMax}
              value={namaArab}
              onValueChange={setNamaArab}
              sourceText={nama}
              arabicContext="name"
              placeholder="أحمد فوزي"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Jenis Kelamin</label>
            <select
              value={jk}
              onChange={(e) => setJk(e.target.value as JenisKelamin)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Santri'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface QuickAddKelasModalProps {
  open: boolean;
  onClose: () => void;
  mapelList: Mapel[];
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function QuickAddKelasModal({
  open,
  onClose,
  mapelList,
  onNotify,
}: QuickAddKelasModalProps) {
  const [nama, setNama] = useState('');
  const [namaArab, setNamaArab] = useState('');
  const [waliKelas, setWaliKelas] = useState('');
  const [waliEmail, setWaliEmail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNama('');
      setNamaArab('');
      setWaliKelas('');
      setWaliEmail('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createKelas({
        nama,
        namaArab: namaArab.trim() || autoToArabic(nama, 'kelas'),
        waliKelas,
        waliEmail,
        mapelIds: mapelList.map((m) => m.id),
      });
      onNotify(`Kelas ${nama} berhasil ditambahkan!`);
      onClose();
    } catch {
      onNotify('Gagal menambahkan kelas baru.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <h3 className="font-bold text-slate-900 text-base">Tambah Kelas Baru</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nama Kelas (Indonesia)</label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.namaMax}
              value={nama}
              onChange={(e) => {
                const nextNama = e.target.value;
                const prevAuto = nama ? autoToArabic(nama, 'kelas') : '';
                setNama(nextNama);
                if (!namaArab || namaArab === prevAuto) {
                  setNamaArab(autoToArabic(nextNama, 'kelas').slice(0, SCHEMA_LIMITS.namaMax));
                }
              }}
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
              value={namaArab}
              onValueChange={setNamaArab}
              sourceText={nama}
              arabicContext="kelas"
              placeholder="الاول الاولى ب"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nama Wali Kelas</label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.namaMax}
              value={waliKelas}
              onChange={(e) => setWaliKelas(e.target.value)}
              placeholder="Contoh: Ust. Ahmad, S.Pd"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
            {waliKelas.trim() && (
              <p
                dir="rtl"
                className="mt-1 font-amiri text-sm font-bold text-emerald-700 text-right"
              >
                {autoToArabic(waliKelas, 'name')}
              </p>
            )}
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Email Google Wali Kelas</label>
            <input
              type="email"
              maxLength={SCHEMA_LIMITS.emailMax}
              value={waliEmail}
              onChange={(e) => setWaliEmail(e.target.value)}
              placeholder="ustadz@gmail.com"
              className="w-full px-3 py-2 font-mono bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Kelas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
