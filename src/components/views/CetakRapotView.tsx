import { Layers, Printer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Kelas,
  MadrasahProfile,
  Mapel,
  PreviewZoom,
  PrintPaperSize,
  Santri,
  UserSession,
  WaliKelas,
} from '../../types';
import { RapotSheet } from '../RapotSheet';

interface CetakRapotViewProps {
  session: UserSession;
  madrasah: MadrasahProfile;
  kelasList: Kelas[];
  mapelList: Mapel[];
  santriList: Santri[];
  waliList: WaliKelas[];
  selectedClassId: string;
  selectedSantriId: string;
  paperSize: PrintPaperSize;
  onSelectClass: (kelasId: string) => void;
  onSelectSantri: (santriId: string) => void;
  onChangePaperSize: (size: PrintPaperSize) => void;
  onPrintSingle: (santriId: string, size: PrintPaperSize) => void;
  onPrintMassal: (kelasId: string, size: PrintPaperSize) => void;
}

export function CetakRapotView({
  session,
  madrasah,
  kelasList,
  mapelList,
  santriList,
  waliList,
  selectedClassId,
  selectedSantriId,
  paperSize,
  onSelectClass,
  onSelectSantri,
  onChangePaperSize,
  onPrintSingle,
  onPrintMassal,
}: CetakRapotViewProps) {
  const [zoom, setZoom] = useState<PreviewZoom>('fit');
  const [computedScale, setComputedScale] = useState(1);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);
  const [sheetWidth, setSheetWidth] = useState<number | undefined>(undefined);

  const stageRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  const activeKelasId =
    selectedClassId !== 'ALL' ? selectedClassId : kelasList[0]?.id || '';
  const activeKelas = kelasList.find((k) => k.id === activeKelasId);

  const classSantri = useMemo(() => {
    return santriList
      .filter((s) => !activeKelasId || s.kelasId === activeKelasId)
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [santriList, activeKelasId]);

  const currentSantri =
    classSantri.find((s) => s.id === selectedSantriId) || classSantri[0] || santriList[0];

  const waliObj = useMemo(() => {
    if (!activeKelas) return undefined;
    return waliList.find(
      (w) =>
        w.kelasId === activeKelas.id ||
        (activeKelas.waliEmail && w.email === activeKelas.waliEmail)
    );
  }, [waliList, activeKelas]);

  useEffect(() => {
    const recalc = () => {
      const stage = stageRef.current;
      const sheet = sheetRef.current;
      if (!stage || !sheet) return;

      const sheetW = sheet.offsetWidth || 812;
      const sheetH = sheet.offsetHeight || 1247;
      const availW = Math.max(stage.clientWidth - 32, 300);
      const availH = Math.max(stage.clientHeight - 28, 360);

      let nextScale = 1;
      if (zoom === 'fit') {
        nextScale = Math.min(availW / sheetW, availH / sheetH, 1);
      } else if (zoom === '75') {
        nextScale = Math.min(0.75, availW / sheetW);
      } else {
        nextScale = 1;
      }

      const roundedScale = Math.floor(nextScale * 1000) / 1000;
      const nextHeight = Math.ceil(sheetH * roundedScale);

      setComputedScale((prev) => (Math.abs(prev - roundedScale) > 0.005 ? roundedScale : prev));
      setSheetWidth((prev) => (prev === sheetW ? prev : sheetW));
      setScaledHeight((prev) => (prev !== undefined && Math.abs(prev - nextHeight) <= 2 ? prev : nextHeight));
    };

    recalc();
    const observer = new ResizeObserver(recalc);
    if (stageRef.current) observer.observe(stageRef.current);
    if (sheetRef.current) observer.observe(sheetRef.current);
    window.addEventListener('resize', recalc);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', recalc);
    };
  }, [zoom, paperSize, currentSantri?.id, mapelList.length]);

  const sheetClass = paperSize === 'F4' ? 'paper-sheet-F4' : 'paper-sheet-A4';
  const paperDimsText = paperSize === 'F4' ? 'F4 (215 × 330 mm)' : 'A4 (210 × 297 mm)';

  if (!currentSantri) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Belum ada santri untuk dicetak rapotnya pada kelas ini.
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full lg:h-screen lg:overflow-hidden bg-[#E9EEF4]">
      {/* TOP TOOLBAR CETAK RAPOT */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 no-print shrink-0 z-10">
        <div className="flex flex-wrap items-center gap-2">
          {session.role === 'admin' && kelasList.length > 1 && (
            <select
              value={activeKelasId}
              onChange={(e) => onSelectClass(e.target.value)}
              aria-label="Pilih kelas"
              className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {kelasList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
          )}

          <select
            value={currentSantri.id}
            onChange={(e) => onSelectSantri(e.target.value)}
            aria-label="Pilih santri"
            className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 max-w-[220px] truncate"
          >
            {classSantri.map((s) => (
              <option key={s.id} value={s.id}>
                Santri: {s.nama}
              </option>
            ))}
          </select>

          {/* Paper Size Selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => onChangePaperSize('F4')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                paperSize === 'F4'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              F4 (215×330)
            </button>
            <button
              type="button"
              onClick={() => onChangePaperSize('A4')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                paperSize === 'A4'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              A4 (210×297)
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setZoom('fit')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                zoom === 'fit'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Full 1 Halaman
            </button>
            <button
              type="button"
              onClick={() => setZoom('75')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors ${
                zoom === '75' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              75%
            </button>
            <button
              type="button"
              onClick={() => setZoom('100')}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-colors ${
                zoom === '100' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              100%
            </button>
          </div>

          <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 tabular-nums pl-1">
            <span>{paperDimsText}</span>
            <span aria-hidden="true">·</span>
            <span>Margin 1,5 cm</span>
            <span aria-hidden="true">·</span>
            <span>{Math.round(computedScale * 100)}%</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPrintMassal(activeKelasId, paperSize)}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Cetak Massal ({classSantri.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onPrintSingle(currentSantri.id, paperSize)}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak {paperSize} Ini</span>
          </button>
        </div>
      </div>

      {/* FULL F4 / A4 PREVIEW STAGE (EXACT 1.5 CM PAPER MARGIN) */}
      <div
        ref={stageRef}
        className="flex-1 overflow-y-scroll overflow-x-auto p-3.5 flex justify-center items-start pb-20 lg:pb-3.5"
      >
        <div
          className="paper-preview-scaler flex justify-center shrink-0"
          style={{
            transform: `scale(${computedScale})`,
            width: sheetWidth ? `${sheetWidth}px` : undefined,
            height: scaledHeight ? `${scaledHeight}px` : undefined,
          }}
        >
          <div
            ref={sheetRef}
            className={`bg-white ${sheetClass} shadow-xl border border-slate-300 text-black flex flex-col`}
          >
            <RapotSheet
              santri={currentSantri}
              kelas={activeKelas}
              madrasah={madrasah}
              mapelList={mapelList}
              allSantri={santriList}
              waliObj={waliObj}
              paperSize={paperSize}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
