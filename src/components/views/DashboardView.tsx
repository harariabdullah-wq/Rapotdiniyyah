import {
  FileEdit,
  Folder,
  Printer,
  Search,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppTab, Kelas, MadrasahProfile, Mapel, Santri, UserSession } from '../../types';
import { calculateSantriStats, getMapelForClass, getSantriRankInClass } from '../../utils/rapot';

interface DashboardViewProps {
  session: UserSession;
  madrasah: MadrasahProfile;
  kelasList: Kelas[];
  mapelList: Mapel[];
  santriList: Santri[];
  selectedClassId: string;
  onSelectClass: (kelasId: string) => void;
  onNavigate: (tab: AppTab) => void;
  onSelectSantriForTab: (santriId: string, tab: AppTab) => void;
  onOpenAddSantri: () => void;
  onOpenAddKelas: () => void;
}

export function DashboardView({
  session,
  madrasah,
  kelasList,
  mapelList,
  santriList,
  selectedClassId,
  onSelectClass,
  onNavigate,
  onSelectSantriForTab,
  onOpenAddSantri,
  onOpenAddKelas,
}: DashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const scopedSantri = useMemo(() => {
    const base =
      selectedClassId === 'ALL'
        ? santriList
        : santriList.filter((s) => s.kelasId === selectedClassId);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        (s.namaArab || '').includes(q)
    );
  }, [santriList, selectedClassId, searchQuery]);

  const sortedSantri = useMemo(() => {
    return [...scopedSantri].sort((a, b) => {
      const kelasA = kelasList.find((k) => k.id === a.kelasId);
      const kelasB = kelasList.find((k) => k.id === b.kelasId);
      const rankA = getSantriRankInClass(a.id, santriList, getMapelForClass(kelasA, mapelList));
      const rankB = getSantriRankInClass(b.id, santriList, getMapelForClass(kelasB, mapelList));
      return rankA - rankB || a.nama.localeCompare(b.nama);
    });
  }, [scopedSantri, santriList, kelasList, mapelList]);

  return (
    <div className="p-6 space-y-6 pb-24 lg:pb-6">
      {/* Top Search & Quick Add Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[240px] bg-white rounded-2xl border border-slate-200/80 p-1.5 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama santri atau Nomor Daftar Qaid (NIS)..."
            className="w-full text-xs sm:text-sm bg-transparent outline-none text-slate-700 placeholder:text-slate-400 pr-3"
          />
        </div>

        {session.role === 'admin' && kelasList.length > 1 && (
          <select
            value={selectedClassId}
            onChange={(e) => onSelectClass(e.target.value)}
            aria-label="Filter kelas"
            className="px-3.5 py-3 bg-white border border-slate-200/80 rounded-2xl text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">Semua Kelas ({kelasList.length})</option>
            {kelasList.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={onOpenAddSantri}
          className="flex items-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-2xl transition-colors shrink-0 whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>Tambah Santri</span>
        </button>
      </div>

      {/* Quick Access Section */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-800">Akses Cepat</h2>
          <span className="text-xs text-slate-500">
            Tahun Ajaran {madrasah.tahunAjaran} · Semester {madrasah.semester}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('input-nilai')}
            className="text-left bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-2xl p-5 hover:from-emerald-600 hover:to-emerald-700 transition-all"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <FileEdit className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold text-emerald-50">1 Halaman</span>
            </div>
            <h3 className="font-bold text-sm">Input Nilai Cepat</h3>
            <p className="text-xs text-emerald-50 mt-0.5 tabular-nums">
              {mapelList.length} Mata Pelajaran Bilingual
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cetak-rapot')}
            className="text-left bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-emerald-300 transition-all"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Printer className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold text-slate-500">F4 / A4</span>
            </div>
            <h3 className="font-bold text-sm text-slate-800">Cetak Rapot Massal</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Format <span className="font-amiri text-sm font-bold text-slate-700">كشف الدرجات</span>{' '}
              Resmi
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('biodata')}
            className="text-left bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-emerald-300 transition-all"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                {santriList.length} Santri
              </span>
            </div>
            <h3 className="font-bold text-sm text-slate-800">Biodata Santri</h3>
            <p className="text-xs text-slate-500 mt-0.5">Identitas & Cetak Lembar Diri</p>
          </button>
        </div>
      </section>

      {/* Folders / Daftar Kelas */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-800">
            Kelas / Marhalah ({kelasList.length})
          </h2>
          {session.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenAddKelas}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors"
            >
              + Tambah Kelas
            </button>
          )}
        </div>

        {kelasList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-xs text-slate-500">
            Belum ada kelas yang ditugaskan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {kelasList.map((k) => {
              const countInClass = santriList.filter((s) => s.kelasId === k.id).length;
              const classMapelCount = getMapelForClass(k, mapelList).length;
              const isSelected = selectedClassId === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => {
                    onSelectClass(k.id);
                    onNavigate('santri');
                  }}
                  className={`text-left bg-white rounded-2xl p-4 border transition-all ${
                    isSelected
                      ? 'border-emerald-400 ring-1 ring-emerald-200'
                      : 'border-slate-200/80 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Folder className="w-5 h-5" />
                    </div>
                    <span className="font-amiri text-emerald-700 font-bold text-sm">
                      {k.namaArab}
                    </span>
                  </div>
                  <h3 className="font-bold text-xs text-slate-800 truncate">{k.nama}</h3>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {k.waliKelas || 'Belum ada wali kelas'}
                  </p>
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-500 tabular-nums">{countInClass} santri</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      {classMapelCount} mapel
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Daftar Santri & Rekap Nilai */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-800">Daftar Santri & Rekap Nilai</h2>
          <button
            type="button"
            onClick={() => onNavigate('santri')}
            className="text-xs font-semibold text-slate-500 hover:text-emerald-600 transition-colors"
          >
            Lihat Semua &rarr;
          </button>
        </div>

        {sortedSantri.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-3">
            <p className="text-xs text-slate-500">
              {searchQuery
                ? 'Tidak ada santri yang sesuai dengan kata kunci pencarian.'
                : 'Belum ada data santri di kelas ini.'}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={onOpenAddSantri}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors"
              >
                Tambah Santri Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {sortedSantri.map((s) => {
              const kelasObj = kelasList.find((k) => k.id === s.kelasId);
              const classMapel = getMapelForClass(kelasObj, mapelList);
              const stats = calculateSantriStats(s, classMapel);
              const rank = getSantriRankInClass(s.id, santriList, classMapel);
              return (
                <div
                  key={s.id}
                  className="bg-white rounded-xl px-4 py-3 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 hover:border-emerald-200 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold text-xs tabular-nums flex items-center justify-center shrink-0">
                      #{rank}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{s.nama}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono tabular-nums">NIS {s.nis}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-amiri text-emerald-700 text-xs">
                          {s.namaArab || '-'}
                        </span>
                        {kelasObj && selectedClassId === 'ALL' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{kelasObj.nama}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right tabular-nums">
                      <p className="text-xs font-extrabold text-slate-800">
                        {stats.total}{' '}
                        <span className="text-[11px] font-medium text-slate-500">
                          (Avg {stats.avg})
                        </span>
                      </p>
                      <p className="text-[11px] text-emerald-700 font-medium">
                        Kepribadian {s.kepribadian.kelakuan}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectSantriForTab(s.id, 'input-nilai')}
                        title="Input Nilai"
                        className="p-2 bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 rounded-lg transition-colors"
                      >
                        <FileEdit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectSantriForTab(s.id, 'cetak-rapot')}
                        title="Cetak Rapot F4"
                        className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
