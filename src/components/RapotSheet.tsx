import { useLayoutEffect, useRef, useState } from 'react';
import type { Kelas, MadrasahProfile, Mapel, PrintPaperSize, Santri, WaliKelas } from '../types';
import { autoToArabic } from '../utils/arabicAuto';
import {
  calculateSantriStats,
  getMapelForClass,
  getSantriRankInClass,
  predikatKepribadian,
  terbilangArab,
  terbilangIndonesia,
  toArabicDigits,
} from '../utils/rapot';

interface RapotSheetProps {
  santri: Santri;
  kelas: Kelas | undefined;
  madrasah: MadrasahProfile;
  mapelList: Mapel[];
  allSantri: Santri[];
  waliObj: WaliKelas | undefined;
  paperSize?: PrintPaperSize;
}

export function DefaultAttahiyyahEmblem({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`${className} text-emerald-700`} aria-hidden="true">
      <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="4" />
      <path
        d="M25,65 Q50,30 75,65 M50,35 L50,75 M35,45 Q50,25 65,45"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
    </svg>
  );
}

export function RapotSheet({
  santri,
  kelas,
  madrasah,
  mapelList,
  allSantri,
  waliObj,
  paperSize = 'F4',
}: RapotSheetProps) {
  const orderedMapel = getMapelForClass(kelas, mapelList);
  const mapelA = orderedMapel.filter((m) => m.kategori === 'A');
  const mapelB = orderedMapel.filter((m) => m.kategori === 'B');
  const mapelC = orderedMapel.filter((m) => m.kategori === 'C');
  const mapelD = orderedMapel.filter((m) => m.kategori === 'D');

  const stats = calculateSantriStats(santri, orderedMapel);
  const rank = getSantriRankInClass(santri.id, allSantri, orderedMapel);
  const arabRank = toArabicDigits(rank);
  const displayNamaArab = santri.namaArab?.trim() || autoToArabic(santri.nama, 'name');
  const rawWaliName = kelas?.waliKelas || waliObj?.nama || '';
  const waliNamaArab = rawWaliName ? autoToArabic(rawWaliName, 'name') : 'مدرس خصوصي';

  const isA4 = paperSize === 'A4';
  const isDense = isA4 || orderedMapel.length > 11;

  // Stable one-way vertical fit safeguard: measures natural (un-transformed) content height
  // without toggling layout dimensions or observing itself, preventing any ResizeObserver oscillation.
  const outerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);

  useLayoutEffect(() => {
    let active = true;
    const recalcFit = () => {
      if (!active) return;
      const outer = outerRef.current;
      const content = contentRef.current;
      if (!outer || !content) return;

      const availH = outer.clientHeight;
      const naturalH = content.offsetHeight;
      if (availH > 0 && naturalH > availH + 2) {
        const next = Math.floor(Math.max(0.72, (availH - 2) / naturalH) * 1000) / 1000;
        setFitScale((prev) => (Math.abs(prev - next) > 0.003 ? next : prev));
      } else {
        setFitScale((prev) => (prev === 1 ? prev : 1));
      }
    };

    recalcFit();
    void document.fonts?.ready.then(recalcFit);
    return () => {
      active = false;
    };
  }, [
    paperSize,
    orderedMapel.length,
    santri.id,
    santri.catatan,
    madrasah.ttdKepalaUrl,
    waliObj?.ttdUrl,
  ]);

  // Adaptive spacing tokens for F4 (298mm printable) vs A4 (265mm printable)
  const cellPy = isDense ? 'py-[2.5px] px-1.5' : 'py-[4.5px] px-1.5';
  const catPy = isDense ? 'py-[2px] px-1.5' : 'py-[3px] px-1.5';
  const latinTableText = isDense ? 'text-[10.5px] leading-[1.25]' : 'text-[11.5px] leading-[1.3]';
  const arabTableText = isDense ? 'text-[14px] leading-[1.15]' : 'text-[15.5px] leading-[1.2]';
  const rowHeightClass = isDense ? 'h-[21px]' : 'h-[25px]';
  const sigBoxHeight = isDense ? 'h-12' : 'h-16';

  return (
    <div ref={outerRef} className="w-full h-full overflow-hidden text-black bg-white">
      <div
        ref={contentRef}
        style={
          fitScale < 1
            ? {
                transform: `scale(${fitScale})`,
                transformOrigin: 'top center',
              }
            : undefined
        }
        className="font-sans flex flex-col w-full"
      >
        <div>
          {/* 1. KOP SURAT ATTAHIYYAH */}
          <div
            className={`relative border-b-2 border-black ${
              isDense ? 'pb-1.5 mb-1.5' : 'pb-2 mb-2.5'
            }`}
          >
            <div
              className={`absolute left-0 top-0 flex items-center justify-center ${
                isDense ? 'w-13 h-13' : 'w-15 h-15'
              }`}
            >
              {madrasah.logoUrl ? (
                <img
                  src={madrasah.logoUrl}
                  alt={`Logo ${madrasah.nama}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <DefaultAttahiyyahEmblem className="w-full h-full" />
              )}
            </div>

            <div className="text-center px-14">
              <p
                dir="rtl"
                className={`font-amiri font-bold leading-tight ${
                  isDense ? 'text-[19px]' : 'text-[22px]'
                }`}
              >
                {madrasah.kopBaris1}
              </p>
              <p
                dir="rtl"
                className={`font-amiri font-bold leading-tight ${
                  isDense ? 'text-[22px]' : 'text-[26px]'
                }`}
              >
                {madrasah.kopBaris2}
              </p>
              <p className={`text-slate-900 font-sans ${isDense ? 'text-[10px]' : 'text-[11px]'}`}>
                Alamat : {madrasah.alamat}
              </p>
            </div>
          </div>

          {/* 2. JUDUL RAPOT */}
          <h2
            dir="rtl"
            className={`text-center font-amiri font-bold tracking-wide leading-none ${
              isDense ? 'text-[21px] mb-1.5' : 'text-[25px] mb-2.5'
            }`}
          >
            {madrasah.judulRapot}
          </h2>

          {/* 3. KOTAK UTAMA BERBINGKAI HITAM */}
          <div
            style={{ border: '1.5px solid #000' }}
            className={isDense ? 'p-2.5 space-y-2' : 'p-3 space-y-3'}
          >
            {/* Header Identitas Santri (Tabel RTL Rapi & Sejajar) */}
            <div
              className={isDense ? 'pb-1.5' : 'pb-2'}
              style={{ borderBottom: '1px solid #000' }}
            >
              <table dir="rtl" className="w-full border-collapse font-bold">
                <tbody>
                  <tr>
                    <td
                      className={`font-amiri font-bold text-right whitespace-nowrap align-middle py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      الاسم
                    </td>
                    <td
                      className={`font-amiri font-bold text-center whitespace-nowrap align-middle px-1.5 py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      :
                    </td>
                    <td className="text-right align-middle pl-4 py-0.5 w-full leading-[1.25] text-black">
                      <div className="inline-flex items-baseline flex-wrap gap-x-2.5">
                        <span
                          dir="ltr"
                          className={`font-sans font-bold text-black ${
                            isDense ? 'text-[11px]' : 'text-[12px]'
                          }`}
                        >
                          {santri.nama}
                        </span>
                        {displayNamaArab && (
                          <span
                            dir="rtl"
                            className={`font-amiri font-bold text-black leading-[1.2] ${
                              isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                            }`}
                          >
                            (<span className="px-1">{displayNamaArab}</span>)
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`font-amiri font-bold text-right whitespace-nowrap align-middle py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      المرحلة \ الفصل
                    </td>
                    <td
                      className={`font-amiri font-bold text-center whitespace-nowrap align-middle px-1.5 py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      :
                    </td>
                    <td
                      className={`font-amiri font-bold text-right whitespace-nowrap align-middle py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      {toArabicDigits(kelas ? kelas.namaArab : 'الاول الاولى أ')}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className={`font-amiri font-bold text-right whitespace-nowrap align-middle py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      رقم دفتر القيد
                    </td>
                    <td
                      className={`font-amiri font-bold text-center whitespace-nowrap align-middle px-1.5 py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      :
                    </td>
                    <td
                      className={`font-amiri font-bold text-right whitespace-nowrap align-middle pl-4 py-0.5 w-full leading-[1.25] text-black ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      {toArabicDigits(santri.nis)}
                    </td>
                    <td
                      className={`font-amiri font-bold text-right whitespace-nowrap align-middle py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      سنة الدراسية
                    </td>
                    <td
                      className={`font-amiri font-bold text-center whitespace-nowrap align-middle px-1.5 py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      :
                    </td>
                    <td
                      className={`font-amiri font-bold text-right whitespace-nowrap align-middle py-0.5 leading-[1.25] ${
                        isDense ? 'text-[15.5px]' : 'text-[17.5px]'
                      }`}
                    >
                      <span dir="ltr" className="inline-block font-amiri">
                        {toArabicDigits(madrasah.tahunAjaran)}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* TABEL NILAI KEMBAR KIRI-KANAN */}
            <div className="grid grid-cols-2 gap-2">
              {/* TABEL SISI KIRI (INDONESIA - LTR) */}
              <div>
                <table
                  className={`w-full border-collapse ${latinTableText}`}
                  style={{ border: '1px solid #000' }}
                >
                  <thead>
                    <tr
                      style={{ borderBottom: '1.5px solid #000' }}
                      className={`bg-slate-50 ${rowHeightClass}`}
                    >
                      <th
                        className={`${cellPy} text-center w-6`}
                        style={{ borderRight: '1px dotted #000' }}
                      >
                        No
                      </th>
                      <th
                        className={`${cellPy} text-left`}
                        style={{ borderRight: '1px dotted #000' }}
                      >
                        Mata Pelajaran
                      </th>
                      <th
                        className={`${cellPy} text-center w-10`}
                        style={{ borderRight: '1px dotted #000' }}
                      >
                        Angka
                      </th>
                      <th className={`${cellPy} text-left`}>Huruf</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderedMapel.length === 0 && (
                      <tr className={rowHeightClass} style={{ borderBottom: '1px dotted #000' }}>
                        <td colSpan={4} className={`${cellPy} text-center italic text-slate-500`}>
                          Belum ada mata pelajaran pada kelas ini
                        </td>
                      </tr>
                    )}

                    {/* Block A */}
                    {mapelA.length > 0 && (
                      <>
                        <tr
                          style={{ borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderRight: '1px dotted #000' }}
                          >
                            A
                          </td>
                          <td colSpan={3} className={catPy}>
                            TES TULIS
                          </td>
                        </tr>
                        {mapelA.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {idx + 1}
                              </td>
                              <td className={cellPy} style={{ borderRight: '1px dotted #000' }}>
                                {m.nama}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {score}
                              </td>
                              <td className={`${cellPy} italic`}>{terbilangIndonesia(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Block B */}
                    {mapelB.length > 0 && (
                      <>
                        <tr
                          style={{ borderTop: '1px solid #000', borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderRight: '1px dotted #000' }}
                          >
                            B
                          </td>
                          <td colSpan={3} className={catPy}>
                            QIROATUL KUTUB
                          </td>
                        </tr>
                        {mapelB.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {mapelA.length + idx + 1}
                              </td>
                              <td className={cellPy} style={{ borderRight: '1px dotted #000' }}>
                                {m.nama}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {score}
                              </td>
                              <td className={`${cellPy} italic`}>{terbilangIndonesia(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Block C */}
                    {mapelC.length > 0 && (
                      <>
                        <tr
                          style={{ borderTop: '1px solid #000', borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderRight: '1px dotted #000' }}
                          >
                            C
                          </td>
                          <td colSpan={3} className={catPy}>
                            MUHAFADZOH
                          </td>
                        </tr>
                        {mapelC.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {mapelA.length + mapelB.length + idx + 1}
                              </td>
                              <td className={cellPy} style={{ borderRight: '1px dotted #000' }}>
                                {m.nama}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {score}
                              </td>
                              <td className={`${cellPy} italic`}>{terbilangIndonesia(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Block D */}
                    {mapelD.length > 0 && (
                      <>
                        <tr
                          style={{ borderTop: '1px solid #000', borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderRight: '1px dotted #000' }}
                          >
                            D
                          </td>
                          <td colSpan={3} className={catPy}>
                            PROGRAM UNGGULAN
                          </td>
                        </tr>
                        {mapelD.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {mapelA.length + mapelB.length + mapelC.length + idx + 1}
                              </td>
                              <td className={cellPy} style={{ borderRight: '1px dotted #000' }}>
                                {m.nama}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold tabular-nums`}
                                style={{ borderRight: '1px dotted #000' }}
                              >
                                {score}
                              </td>
                              <td className={`${cellPy} italic`}>{terbilangIndonesia(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Rekap Rows Indonesia */}
                    <tr
                      style={{ borderTop: '1.5px solid #000', borderBottom: '1px dotted #000' }}
                      className={`font-bold ${rowHeightClass}`}
                    >
                      <td colSpan={2} className={`${cellPy} text-left pl-2`}>
                        JUMLAH
                      </td>
                      <td
                        className={`${cellPy} text-center tabular-nums`}
                        style={{ borderRight: '1px dotted #000', borderLeft: '1px dotted #000' }}
                      >
                        {stats.total}
                      </td>
                      <td className={`${cellPy} text-center font-bold`}>RATA-RATA</td>
                    </tr>
                    <tr className={`font-bold ${rowHeightClass}`}>
                      <td colSpan={2} className={`${cellPy} text-left pl-2`}>
                        RANGKING
                      </td>
                      <td
                        className={`${cellPy} text-center tabular-nums`}
                        style={{ borderRight: '1px dotted #000', borderLeft: '1px dotted #000' }}
                      >
                        {rank}
                      </td>
                      <td className={`${cellPy} text-center font-bold tabular-nums`}>{stats.avg}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* TABEL SISI KANAN (ARAB - RTL, FULL TRADITIONAL ARABIC) */}
              <div dir="rtl">
                <table
                  className={`w-full border-collapse font-amiri ${arabTableText}`}
                  style={{ border: '1px solid #000' }}
                >
                  <thead>
                    <tr
                      style={{ borderBottom: '1.5px solid #000' }}
                      className={`bg-slate-50 font-bold ${rowHeightClass}`}
                    >
                      <th
                        className={`${cellPy} text-center w-7`}
                        style={{ borderLeft: '1px dotted #000' }}
                      >
                        الرقم
                      </th>
                      <th
                        className={`${cellPy} text-right`}
                        style={{ borderLeft: '1px dotted #000' }}
                      >
                        المواد و الفنون
                      </th>
                      <th
                        className={`${cellPy} text-center w-11`}
                        style={{ borderLeft: '1px dotted #000' }}
                      >
                        المكتسبة
                      </th>
                      <th className={`${cellPy} text-right`}>اللفظ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderedMapel.length === 0 && (
                      <tr className={rowHeightClass} style={{ borderBottom: '1px dotted #000' }}>
                        <td colSpan={4} className={`${cellPy} text-center text-slate-500`}>
                          لا توجد مواد دراسية
                        </td>
                      </tr>
                    )}

                    {/* Block A Arab */}
                    {mapelA.length > 0 && (
                      <>
                        <tr
                          style={{ borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderLeft: '1px dotted #000' }}
                          >
                            أ
                          </td>
                          <td colSpan={3} className={catPy}>
                            الكتابة
                          </td>
                        </tr>
                        {mapelA.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(idx + 1)}
                              </td>
                              <td className={cellPy} style={{ borderLeft: '1px dotted #000' }}>
                                {m.namaArab}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(score)}
                              </td>
                              <td className={cellPy}>{terbilangArab(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Block B Arab */}
                    {mapelB.length > 0 && (
                      <>
                        <tr
                          style={{ borderTop: '1px solid #000', borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderLeft: '1px dotted #000' }}
                          >
                            ب
                          </td>
                          <td colSpan={3} className={catPy}>
                            القراءة الكتب
                          </td>
                        </tr>
                        {mapelB.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(mapelA.length + idx + 1)}
                              </td>
                              <td className={cellPy} style={{ borderLeft: '1px dotted #000' }}>
                                {m.namaArab}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(score)}
                              </td>
                              <td className={cellPy}>{terbilangArab(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Block C Arab */}
                    {mapelC.length > 0 && (
                      <>
                        <tr
                          style={{ borderTop: '1px solid #000', borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderLeft: '1px dotted #000' }}
                          >
                            ج
                          </td>
                          <td colSpan={3} className={catPy}>
                            المحافظة
                          </td>
                        </tr>
                        {mapelC.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(mapelA.length + mapelB.length + idx + 1)}
                              </td>
                              <td className={cellPy} style={{ borderLeft: '1px dotted #000' }}>
                                {m.namaArab}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(score)}
                              </td>
                              <td className={cellPy}>{terbilangArab(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Block D Arab */}
                    {mapelD.length > 0 && (
                      <>
                        <tr
                          style={{ borderTop: '1px solid #000', borderBottom: '1px dotted #000' }}
                          className="font-bold bg-slate-50/70"
                        >
                          <td
                            className={`${catPy} text-center`}
                            style={{ borderLeft: '1px dotted #000' }}
                          >
                            د
                          </td>
                          <td colSpan={3} className={catPy}>
                            نشاط الافضلية
                          </td>
                        </tr>
                        {mapelD.map((m, idx) => {
                          const score = santri.nilai?.[m.id] ?? 0;
                          return (
                            <tr
                              key={m.id}
                              style={{ borderBottom: '1px dotted #000' }}
                              className={rowHeightClass}
                            >
                              <td
                                className={`${cellPy} text-center font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(mapelA.length + mapelB.length + mapelC.length + idx + 1)}
                              </td>
                              <td className={cellPy} style={{ borderLeft: '1px dotted #000' }}>
                                {m.namaArab}
                              </td>
                              <td
                                className={`${cellPy} text-center font-bold font-amiri`}
                                style={{ borderLeft: '1px dotted #000' }}
                              >
                                {toArabicDigits(score)}
                              </td>
                              <td className={cellPy}>{terbilangArab(score)}</td>
                            </tr>
                          );
                        })}
                      </>
                    )}

                    {/* Rekap Rows Arab */}
                    <tr
                      style={{ borderTop: '1.5px solid #000', borderBottom: '1px dotted #000' }}
                      className={`font-bold ${rowHeightClass}`}
                    >
                      <td colSpan={2} className={`${cellPy} text-right pr-2`}>
                        المجموع
                      </td>
                      <td
                        className={`${cellPy} text-center font-amiri`}
                        style={{ borderLeft: '1px dotted #000', borderRight: '1px dotted #000' }}
                      >
                        {toArabicDigits(stats.total)}
                      </td>
                      <td className={`${cellPy} text-center`}>المعدل التراكمي</td>
                    </tr>
                    <tr className={`font-bold ${rowHeightClass}`}>
                      <td colSpan={2} className={`${cellPy} text-right pr-2`}>
                        الدرجة
                      </td>
                      <td
                        className={`${cellPy} text-center font-amiri`}
                        style={{ borderLeft: '1px dotted #000', borderRight: '1px dotted #000' }}
                      >
                        {arabRank}
                      </td>
                      <td className={`${cellPy} text-center font-amiri`}>
                        {toArabicDigits(stats.avg)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* BLOK KEPRIBADIAN & ABSENSI */}
            <div
              className={`grid grid-cols-2 gap-3 ${isDense ? 'text-[10.5px] pt-1.5' : 'text-[11.5px] pt-2'}`}
              style={{ borderTop: '1px solid #000' }}
            >
              {/* Kepribadian */}
              <div className={isDense ? 'space-y-0.5' : 'space-y-1'}>
                <p
                  className="font-bold text-center pb-0.5"
                  style={{ borderBottom: '1px dotted #000' }}
                >
                  KEPRIBADIAN
                </p>
                <div
                  className="flex justify-between py-0.5"
                  style={{ borderBottom: '1px dotted #000' }}
                >
                  <span>1. Kelakuan</span>
                  <span className="font-bold">
                    {santri.kepribadian.kelakuan} — {predikatKepribadian(santri.kepribadian.kelakuan)}
                  </span>
                </div>
                <div
                  className="flex justify-between py-0.5"
                  style={{ borderBottom: '1px dotted #000' }}
                >
                  <span>2. Kerajinan</span>
                  <span className="font-bold">
                    {santri.kepribadian.kerajinan} — {predikatKepribadian(santri.kepribadian.kerajinan)}
                  </span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span>3. Kerapihan</span>
                  <span className="font-bold">
                    {santri.kepribadian.kerapihan} — {predikatKepribadian(santri.kepribadian.kerapihan)}
                  </span>
                </div>
              </div>

              {/* Absensi Bilingual */}
              <div className={isDense ? 'space-y-0.5' : 'space-y-1'}>
                <div
                  className="flex justify-between items-baseline font-bold pb-0.5"
                  style={{ borderBottom: '1px dotted #000' }}
                >
                  <span>ABSENSI</span>
                  <span
                    dir="rtl"
                    className={`font-amiri font-bold leading-none ${
                      isDense ? 'text-[14px]' : 'text-[16px]'
                    }`}
                  >
                    كشف الغياب
                  </span>
                </div>
                <div
                  className="flex justify-between items-center py-0.5"
                  style={{ borderBottom: '1px dotted #000' }}
                >
                  <span>
                    Sakit : <strong className="tabular-nums">{santri.absensi.sakit || '-'}</strong>
                  </span>
                  <span
                    className={`font-amiri leading-none ${isDense ? 'text-[14px]' : 'text-[15.5px]'}`}
                    dir="rtl"
                  >
                    بعذر : <strong className="font-amiri">{toArabicDigits(santri.absensi.sakit)}</strong>
                  </span>
                </div>
                <div
                  className="flex justify-between items-center py-0.5"
                  style={{ borderBottom: '1px dotted #000' }}
                >
                  <span>
                    Izin : <strong className="tabular-nums">{santri.absensi.izin || '-'}</strong>
                  </span>
                  <span
                    className={`font-amiri leading-none ${isDense ? 'text-[14px]' : 'text-[15.5px]'}`}
                    dir="rtl"
                  >
                    بغير عذر : <strong className="font-amiri">{toArabicDigits(santri.absensi.izin)}</strong>
                  </span>
                </div>
                <div className="flex justify-between items-center py-0.5">
                  <span>
                    Alpa : <strong className="tabular-nums">{santri.absensi.alpa || '-'}</strong>
                  </span>
                  <span
                    className={`font-amiri leading-none ${isDense ? 'text-[14px]' : 'text-[15.5px]'}`}
                    dir="rtl"
                  >
                    بغير بيان : <strong className="font-amiri">{toArabicDigits(santri.absensi.alpa)}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* BLOK CATATAN WALI KELAS */}
            <div className={isDense ? 'pt-1.5 pb-1' : 'pt-2 pb-1.5'} style={{ borderTop: '1px solid #000' }}>
              <p
                dir="rtl"
                className={`font-amiri text-center font-bold pb-1 leading-none ${
                  isDense ? 'text-[16px]' : 'text-[18px]'
                }`}
                style={{ borderBottom: '1px dotted #000' }}
              >
                الكتابة مدرس خصوصي
              </p>
              <p
                className={`italic text-center px-5 leading-snug ${
                  isDense ? 'text-[10.5px] mt-1.5 min-h-[26px]' : 'text-[11.5px] mt-2 min-h-[34px]'
                }`}
              >
                &ldquo;{santri.catatan || '-'}&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* 4. BLOK TANDA TANGAN (SELALU MUAT DI DALAM AREA MARGIN 1,5 CM) */}
        <div
          className={`flex justify-between items-end font-amiri shrink-0 ${
            isDense ? 'mt-3 pt-1' : 'mt-6 pt-1.5'
          }`}
        >
          <div className="text-center w-52">
            <p
              dir="rtl"
              className={`font-amiri font-bold leading-tight ${
                isDense ? 'text-[16px]' : 'text-[18px]'
              }`}
            >
              مدرس خصوصي
            </p>
            <div className={`${sigBoxHeight} flex items-center justify-center my-0.5 overflow-hidden`}>
              {waliObj && waliObj.ttdUrl && (
                <img
                  src={waliObj.ttdUrl}
                  alt={`Tanda tangan ${waliObj.nama}`}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              )}
            </div>
            <p
              dir="rtl"
              className={`font-amiri font-bold underline leading-tight ${
                isDense ? 'text-[17px]' : 'text-[19px]'
              }`}
            >
              {waliNamaArab}
            </p>
          </div>

          <div className="text-center w-60">
            <p
              className={`font-amiri leading-tight ${isDense ? 'text-[14.5px]' : 'text-[16px]'}`}
              dir="rtl"
            >
              تانجيرانج {madrasah.tglRapotArab}
            </p>
            <p
              dir="rtl"
              className={`font-amiri font-bold leading-tight ${
                isDense ? 'text-[16px]' : 'text-[18px]'
              }`}
            >
              رايس المدرسة الدينية
            </p>
            <div className={`${sigBoxHeight} flex items-center justify-center my-0.5 overflow-hidden`}>
              {madrasah.ttdKepalaUrl && (
                <img
                  src={madrasah.ttdKepalaUrl}
                  alt={`Tanda tangan ${madrasah.kepalaIndo}`}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              )}
            </div>
            <p
              dir="rtl"
              className={`font-amiri font-bold underline leading-tight ${
                isDense ? 'text-[17px]' : 'text-[19px]'
              }`}
            >
              {madrasah.kepala}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
