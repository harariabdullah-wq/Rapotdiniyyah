import { ArrowRight, Printer, Save } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { updateSantriNilai } from '../../services/firestoreService';
import type { Absensi, Kelas, Kepribadian, KepribadianCode, Mapel, Santri } from '../../types';
import { SCHEMA_LIMITS } from '../../types';
import {
  clampNonNegativeInt,
  clampScore,
  getMapelForClass,
  getSantriRankInClass,
  predikatKepribadian,
  terbilangArab,
  terbilangIndonesia,
  toArabicDigits,
} from '../../utils/rapot';

interface InputNilaiViewProps {
  kelasList: Kelas[];
  santriList: Santri[];
  mapelList: Mapel[];
  selectedClassId: string;
  selectedSantriId: string;
  onSelectSantri: (id: string) => void;
  onOpenPreviewRapot: (santriId: string) => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function InputNilaiView({
  kelasList,
  santriList,
  mapelList,
  selectedClassId,
  selectedSantriId,
  onSelectSantri,
  onOpenPreviewRapot,
  onNotify,
}: InputNilaiViewProps) {
  const scopedSantri = useMemo(() => {
    const base =
      selectedClassId === 'ALL'
        ? santriList
        : santriList.filter((s) => s.kelasId === selectedClassId);
    return [...base].sort((a, b) => a.nama.localeCompare(b.nama));
  }, [santriList, selectedClassId]);

  const currentSantri =
    scopedSantri.find((s) => s.id === selectedSantriId) || scopedSantri[0] || santriList[0];

  const currentKelas = useMemo(
    () => kelasList.find((k) => k.id === currentSantri?.kelasId),
    [kelasList, currentSantri?.kelasId]
  );

  const orderedMapel = useMemo(
    () => getMapelForClass(currentKelas, mapelList),
    [currentKelas, mapelList]
  );

  const currentIndex = currentSantri
    ? scopedSantri.findIndex((s) => s.id === currentSantri.id)
    : -1;
  const prevSantri = currentIndex > 0 ? scopedSantri[currentIndex - 1] : null;
  const nextSantri =
    currentIndex >= 0 && currentIndex < scopedSantri.length - 1
      ? scopedSantri[currentIndex + 1]
      : null;

  const [nilaiDraft, setNilaiDraft] = useState<Record<string, number>>({});
  const [kepribadianDraft, setKepribadianDraft] = useState<Kepribadian>({
    kelakuan: 'A',
    kerajinan: 'A',
    kerapihan: 'A',
  });
  const [absensiDraft, setAbsensiDraft] = useState<Absensi>({ sakit: 0, izin: 0, alpa: 0 });
  const [catatanDraft, setCatatanDraft] = useState('');
  const [focusedMapelId, setFocusedMapelId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!currentSantri) return;
    const nextNilai: Record<string, number> = {};
    for (const m of orderedMapel) {
      nextNilai[m.id] = currentSantri.nilai?.[m.id] ?? 0;
    }
    setNilaiDraft(nextNilai);
    setKepribadianDraft({
      kelakuan: currentSantri.kepribadian?.kelakuan || 'A',
      kerajinan: currentSantri.kepribadian?.kerajinan || 'A',
      kerapihan: currentSantri.kepribadian?.kerapihan || 'A',
    });
    setAbsensiDraft({
      sakit: currentSantri.absensi?.sakit ?? 0,
      izin: currentSantri.absensi?.izin ?? 0,
      alpa: currentSantri.absensi?.alpa ?? 0,
    });
    setCatatanDraft(currentSantri.catatan || '');
    setFocusedMapelId(orderedMapel[0]?.id || '');
  }, [currentSantri, orderedMapel]);

  const categories = useMemo(
    () => [
      {
        kode: 'A',
        label: 'A. TES TULIS',
        arab: 'أ. الكتابة',
        items: orderedMapel.filter((m) => m.kategori === 'A'),
      },
      {
        kode: 'B',
        label: 'B. QIROATUL KUTUB',
        arab: 'ب. القراءة الكتب',
        items: orderedMapel.filter((m) => m.kategori === 'B'),
      },
      {
        kode: 'C',
        label: 'C. MUHAFADZOH',
        arab: 'ج. المحافظة',
        items: orderedMapel.filter((m) => m.kategori === 'C'),
      },
      {
        kode: 'D',
        label: 'D. PROGRAM UNGGULAN',
        arab: 'د. نشاط الافضلية',
        items: orderedMapel.filter((m) => m.kategori === 'D'),
      },
    ],
    [orderedMapel]
  );

  const liveTotal = useMemo(
    () => orderedMapel.reduce((sum, m) => sum + (Number(nilaiDraft[m.id]) || 0), 0),
    [orderedMapel, nilaiDraft]
  );
  const liveAvg = Math.round(liveTotal / (orderedMapel.length || 1));

  const liveRank = useMemo(() => {
    if (!currentSantri) return 1;
    const simulated = santriList.map((s) =>
      s.id === currentSantri.id ? { ...s, nilai: nilaiDraft } : s
    );
    return getSantriRankInClass(currentSantri.id, simulated, orderedMapel);
  }, [currentSantri, santriList, nilaiDraft, orderedMapel]);

  const activeScoreForArab =
    focusedMapelId && nilaiDraft[focusedMapelId] !== undefined
      ? nilaiDraft[focusedMapelId]
      : orderedMapel[0]
        ? (nilaiDraft[orderedMapel[0].id] ?? 0)
        : 0;

  const handleSave = async (andNext: boolean) => {
    if (!currentSantri) return;
    setSaving(true);
    try {
      await updateSantriNilai(currentSantri.id, {
        nilai: { ...(currentSantri.nilai || {}), ...nilaiDraft },
        kepribadian: kepribadianDraft,
        absensi: absensiDraft,
        catatan: catatanDraft,
      });
      onNotify(`Nilai ${currentSantri.nama} berhasil disimpan & disinkronkan!`);
      if (andNext && nextSantri) {
        onSelectSantri(nextSantri.id);
      }
    } catch {
      onNotify('Gagal menyimpan nilai ke Firestore.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!currentSantri) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Belum ada santri untuk diinput nilainya pada kelas terpilih.
        </div>
      </div>
    );
  }

  let rowCounter = 0;

  return (
    <div className="flex-1 flex flex-col h-full lg:h-screen lg:overflow-hidden bg-[#F4F7FA]">
      {/* HEADER BAR KOMPAK (56px) */}
      <div className="h-14 bg-white border-b border-slate-200/80 px-4 flex items-center justify-between shrink-0 gap-3 z-10 no-print">
        {/* Left: Santri Switcher & Prev/Next */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="hidden xl:inline-flex items-center justify-center w-9 h-8 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs tabular-nums shrink-0">
            {currentIndex + 1}/{scopedSantri.length}
          </span>
          <select
            value={currentSantri.id}
            onChange={(e) => onSelectSantri(e.target.value)}
            aria-label="Pilih santri"
            className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none max-w-[230px] truncate"
          >
            {scopedSantri.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama} ({s.nis})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={!prevSantri}
              onClick={() => prevSantri && onSelectSantri(prevSantri.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                !prevSantri
                  ? 'opacity-40 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700'
              }`}
            >
              &lt; Prev
            </button>
            <button
              type="button"
              disabled={!nextSantri}
              onClick={() => nextSantri && onSelectSantri(nextSantri.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                !nextSantri
                  ? 'opacity-40 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700'
              }`}
            >
              Next &gt;
            </button>
          </div>
        </div>

        {/* Middle: Live Rekap Summary (clean typographic readout) */}
        <div className="hidden md:flex items-center gap-4 text-xs shrink-0 tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Jumlah</span>
            <span className="font-extrabold text-emerald-700">{liveTotal}</span>
          </div>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Rata-rata</span>
            <span className="font-extrabold text-emerald-700">{liveAvg}</span>
          </div>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Rank</span>
            <span className="font-extrabold text-slate-900">#{liveRank}</span>
          </div>
        </div>

        {/* Right: Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenPreviewRapot(currentSantri.id)}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview F4</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(false)}
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Nilai'}</span>
          </button>
        </div>
      </div>

      {/* MAIN AREA 12-KOLOM SEJAJAR (ZERO-SCROLL DESKTOP) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSave(false);
        }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden pb-20 lg:pb-3"
      >
        {/* PANEL KIRI (7 KOLOM): TABEL MATA PELAJARAN A, B, C, D */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200/70 flex items-center justify-between shrink-0 gap-2">
            <h3 className="text-xs font-bold text-slate-800 truncate">
              Nilai Mata Pelajaran {currentKelas ? `· ${currentKelas.nama}` : ''} ({orderedMapel.length}{' '}
              Mapel)
            </h3>
            <span className="text-sm font-amiri font-bold text-emerald-700 shrink-0">
              المواد و الدرجات
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            <table className="w-full border-collapse table-fixed">
              <thead className="bg-white sticky top-0 z-10 border-b border-slate-200 text-[11px] font-bold text-slate-500">
                <tr>
                  <th className="py-1.5 pl-3 pr-1 text-center w-9">No</th>
                  <th className="py-1.5 px-2 text-left">Mata Pelajaran</th>
                  <th className="py-1.5 px-2 text-right w-32 hidden sm:table-cell font-amiri text-xs">
                    المادة
                  </th>
                  <th className="py-1.5 px-2 text-center w-20">Nilai</th>
                  <th className="py-1.5 pl-2 pr-3 text-left w-36 hidden md:table-cell">Terbilang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {orderedMapel.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500">
                      Belum ada mata pelajaran yang ditetapkan untuk kelas ini. Admin dapat mengaturnya pada menu{' '}
                      <strong>Data Kelas</strong> atau <strong>Mata Pelajaran</strong>.
                    </td>
                  </tr>
                )}
                {categories.map((cat) => {
                  if (cat.items.length === 0) return null;
                  return (
                    <Fragment key={cat.kode}>
                      <tr className="bg-emerald-50/70 border-y border-emerald-100">
                        <td colSpan={5} className="py-1 px-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-emerald-800">
                              {cat.label}
                            </span>
                            <span className="text-xs font-amiri font-bold text-emerald-700 leading-none">
                              {cat.arab}
                            </span>
                          </div>
                        </td>
                      </tr>
                      {cat.items.map((m) => {
                        rowCounter++;
                        const val = nilaiDraft[m.id] ?? 0;
                        return (
                          <tr key={m.id} className="hover:bg-emerald-50/30 transition-colors">
                            <td className="py-1 pl-3 pr-1 text-center text-[11px] font-bold text-slate-400 tabular-nums">
                              {rowCounter}
                            </td>
                            <td
                              className="py-1 px-2 font-semibold text-slate-800 truncate"
                              title={m.nama}
                            >
                              {m.nama}
                            </td>
                            <td
                              className="py-1 px-2 text-right font-amiri text-sm text-emerald-700 truncate hidden sm:table-cell"
                              dir="rtl"
                            >
                              {m.namaArab}
                            </td>
                            <td className="py-1 px-2 text-center">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={val}
                                onFocus={(e) => {
                                  e.target.select();
                                  setFocusedMapelId(m.id);
                                }}
                                onChange={(e) => {
                                  setFocusedMapelId(m.id);
                                  setNilaiDraft((prev) => ({
                                    ...prev,
                                    [m.id]: clampScore(e.target.value),
                                  }));
                                }}
                                className="w-16 h-7 text-center font-bold text-xs tabular-nums bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                              />
                            </td>
                            <td className="py-1 pl-2 pr-3 text-[11px] text-slate-500 italic truncate hidden md:table-cell">
                              {terbilangIndonesia(val)}
                            </td>
                          </tr>
                        );
                      })}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* PANEL KANAN (5 KOLOM): REKAP, KEPRIBADIAN, ABSENSI, CATATAN */}
        <div className="lg:col-span-5 flex flex-col gap-2.5 min-h-0">
          {/* 1. Live Rekap Banner + Terbilang Arab Aktif */}
          <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-2xl p-3.5 shrink-0">
            <div className="grid grid-cols-3 gap-2 text-center pb-2.5 border-b border-white/20">
              <div>
                <span className="block text-[11px] text-emerald-100 font-semibold">
                  Jumlah / <span className="font-amiri text-sm">المجموع</span>
                </span>
                <span className="block text-xl font-extrabold tabular-nums mt-0.5">
                  {liveTotal}
                </span>
              </div>
              <div className="border-x border-white/20">
                <span className="block text-[11px] text-emerald-100 font-semibold">
                  Rata-rata / <span className="font-amiri text-sm">المعدل</span>
                </span>
                <span className="block text-xl font-extrabold tabular-nums mt-0.5">{liveAvg}</span>
              </div>
              <div>
                <span className="block text-[11px] text-emerald-100 font-semibold">
                  Ranking / <span className="font-amiri text-sm">الدرجة</span>
                </span>
                <span className="block text-xl font-extrabold tabular-nums mt-0.5">
                  #{liveRank}
                </span>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-emerald-100 font-semibold">
                Terbilang Arab Aktif:
              </span>
              <p className="font-amiri text-base font-bold text-white leading-none" dir="rtl">
                {terbilangArab(activeScoreForArab)} ({toArabicDigits(activeScoreForArab)})
              </p>
            </div>
          </div>

          {/* 2. Kepribadian & Absensi Sejajar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
            {/* Kepribadian */}
            <div className="bg-white rounded-2xl p-3 border border-slate-200/80 flex flex-col justify-between">
              <div className="flex justify-between items-center pb-1.5 border-b border-slate-100 mb-2">
                <span className="text-xs font-bold text-slate-800">Kepribadian</span>
                <span className="text-[11px] text-slate-400 font-semibold">A–D</span>
              </div>
              <div className="space-y-1.5 text-xs">
                {(
                  [
                    ['kelakuan', '1. Kelakuan'],
                    ['kerajinan', '2. Kerajinan'],
                    ['kerapihan', '3. Kerapihan'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="grid grid-cols-12 items-center gap-1">
                    <span className="col-span-5 font-semibold text-slate-700 text-[11px]">
                      {label}
                    </span>
                    <select
                      value={kepribadianDraft[field]}
                      onChange={(e) =>
                        setKepribadianDraft((prev) => ({
                          ...prev,
                          [field]: e.target.value as KepribadianCode,
                        }))
                      }
                      className="col-span-7 h-7 px-2 text-[11px] font-bold bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {(['A', 'B', 'C', 'D'] as const).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt} - {predikatKepribadian(opt)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Absensi */}
            <div className="bg-white rounded-2xl p-3 border border-slate-200/80 flex flex-col justify-between">
              <div className="flex justify-between items-center pb-1.5 border-b border-slate-100 mb-2">
                <span className="text-xs font-bold text-slate-800">Absensi</span>
                <span className="text-xs font-amiri text-emerald-700 font-bold leading-none">
                  كشف الغياب
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                {(
                  [
                    ['sakit', 'Sakit', 'بعذر'],
                    ['izin', 'Izin', 'بغير عذر'],
                    ['alpa', 'Alpa', 'بغير بيان'],
                  ] as const
                ).map(([field, label, arab]) => (
                  <div key={field} className="grid grid-cols-12 items-center gap-1">
                    <span className="col-span-7 font-semibold text-slate-700 text-[11px]">
                      {label}{' '}
                      <span className="font-amiri text-emerald-700 ml-0.5">({arab})</span>
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={365}
                      value={absensiDraft[field]}
                      onChange={(e) =>
                        setAbsensiDraft((prev) => ({
                          ...prev,
                          [field]: clampNonNegativeInt(e.target.value, 365),
                        }))
                      }
                      className="col-span-5 h-7 text-center font-bold text-xs tabular-nums bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Catatan Wali Kelas */}
          <div className="bg-white rounded-2xl p-3 border border-slate-200/80 flex flex-col flex-1 min-h-[120px]">
            <div className="flex justify-between items-center pb-1.5 border-b border-slate-100 mb-2 shrink-0">
              <span className="text-xs font-bold text-slate-800">Catatan Wali Kelas</span>
              <span className="text-xs font-amiri text-emerald-700 font-bold leading-none">
                الكتابة مدرس خصوصي
              </span>
            </div>

            <textarea
              maxLength={SCHEMA_LIMITS.catatanMax}
              value={catatanDraft}
              onChange={(e) => setCatatanDraft(e.target.value)}
              placeholder="Tulis pesan motivasi atau catatan perkembangan santri..."
              className="flex-1 w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none italic text-slate-700 resize-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-1.5 mt-2 shrink-0">
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setCatatanDraft(
                      'Jaga niat, kuatkan tekad & perbanyak murojaah. Siapkan dirimu untuk mengikuti sidang munaqosyah.'
                    )
                  }
                  className="text-[11px] bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 px-2 py-1 rounded-lg font-medium transition-colors"
                >
                  + Murojaah
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCatatanDraft(
                      'Pertahankan prestasi luar biasa ini, jadilah teladan bagi teman-temanmu.'
                    )
                  }
                  className="text-[11px] bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 px-2 py-1 rounded-lg font-medium transition-colors"
                >
                  + Prestasi
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCatatanDraft(
                      'Tingkatkan lagi kedisiplinan, kehadiran, dan hafalan di semester berikutnya.'
                    )
                  }
                  className="text-[11px] bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 px-2 py-1 rounded-lg font-medium transition-colors"
                >
                  + Disiplin
                </button>
              </div>

              {nextSantri && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave(true)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-bold rounded-xl transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Simpan & Lanjut</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
