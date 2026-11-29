import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import {
  BookMarked,
  BookOpen,
  Building,
  FileEdit,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Printer,
  Settings,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BiodataPrintSheet } from './components/BiodataPrintSheet';
import { AddSantriModal, QuickAddKelasModal } from './components/QuickAddModals';
import { RapotSheet } from './components/RapotSheet';
import { ToastContainer } from './components/Toast';
import { BiodataView } from './components/views/BiodataView';
import { CetakRapotView } from './components/views/CetakRapotView';
import { DashboardView } from './components/views/DashboardView';
import { InputNilaiView } from './components/views/InputNilaiView';
import { KelasView } from './components/views/KelasView';
import { LoginView, UnauthorizedView, type LoginOptions } from './components/views/LoginView';
import { MapelView } from './components/views/MapelView';
import { PengaturanView } from './components/views/PengaturanView';
import { SantriView } from './components/views/SantriView';
import { WaliKelasView } from './components/views/WaliKelasView';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { DEFAULT_MADRASAH, seedInitialDataIfEmpty } from './services/firestoreService';
import type {
  AppTab,
  Kelas,
  MadrasahProfile,
  Mapel,
  PrintJob,
  PrintPaperSize,
  Santri,
  ToastItem,
  UserSession,
  WaliKelas,
} from './types';
import { getMapelForClass, isSantriNilaiComplete } from './utils/rapot';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Synced Firestore collections
  const [dataLoading, setDataLoading] = useState(true);
  const [madrasah, setMadrasah] = useState<MadrasahProfile>(DEFAULT_MADRASAH);
  const [mapelList, setMapelList] = useState<Mapel[]>([]);
  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [waliList, setWaliList] = useState<WaliKelas[]>([]);
  const [santriList, setSantriList] = useState<Santri[]>([]);

  // Workspace navigation & UI state
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [selectedSantriId, setSelectedSantriId] = useState<string>('');
  const [printPaperSize, setPrintPaperSize] = useState<PrintPaperSize>('F4');
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);

  const [addSantriOpen, setAddSantriOpen] = useState(false);
  const [addKelasOpen, setAddKelasOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const seededRef = useRef(false);

  if (fatalError) {
    throw fatalError;
  }

  const notify = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // =========================================================================
  // 1. AUTHENTICATION & ROLE RESOLUTION
  // =========================================================================
  useEffect(() => {
    let unsubWaliLookup: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubWaliLookup) {
        unsubWaliLookup();
        unsubWaliLookup = null;
      }

      if (!user || !user.email) {
        setSession(null);
        setAuthReady(true);
        setDataLoading(false);
        return;
      }

      const email = user.email.toLowerCase();
      let isAdmin = email === ADMIN_BOOTSTRAP_EMAIL;

      if (!isAdmin) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          if (adminDoc.exists()) {
            isAdmin = true;
          }
        } catch {
          // Non-admin user without admin doc
        }
      }

      if (isAdmin) {
        setSession({
          uid: user.uid,
          email,
          displayName: user.displayName || 'Kepala Madrasah / Admin TU',
          photoURL: user.photoURL || '',
          role: 'admin',
        });
        setAuthReady(true);
        return;
      }

      // Non-admin: listen in real time to their own waliKelas entry
      const waliQuery = query(collection(db, 'waliKelas'), where('email', '==', email));
      unsubWaliLookup = onSnapshot(
        waliQuery,
        (snap) => {
          const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WaliKelas, 'id'>) }));
          const activeWali = docs.find((w) => w.status === 'Aktif') || null;
          const anyWali = activeWali || docs[0] || null;

          setWaliList(docs);
          setSession({
            uid: user.uid,
            email,
            displayName: activeWali?.nama || user.displayName || email,
            photoURL: user.photoURL || '',
            role: activeWali ? 'wali' : 'unauthorized',
            waliRecord: anyWali,
          });
          setAuthReady(true);
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.LIST, 'waliKelas');
          } catch (e) {
            setFatalError(e instanceof Error ? e : new Error(String(e)));
          }
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubWaliLookup) unsubWaliLookup();
    };
  }, []);

  // =========================================================================
  // 2. REAL-TIME FIRESTORE SYNC (STRICTLY SCOPED BY ROLE)
  // =========================================================================
  useEffect(() => {
    if (!session || session.role === 'unauthorized') {
      setKelasList([]);
      setSantriList([]);
      setMapelList([]);
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    const unsubs: Array<() => void> = [];
    setDataLoading(true);

    const startSync = async () => {
      // Auto-seed sample initial data on first Admin login when DB is empty
      if (session.role === 'admin' && !seededRef.current) {
        seededRef.current = true;
        try {
          const seeded = await seedInitialDataIfEmpty();
          if (seeded && !cancelled) {
            notify('Data awal Madrasah Diniyyah Attahiyyah berhasil diinisialisasi ke Firebase.');
          }
        } catch (err) {
          if (!cancelled) {
            setFatalError(err instanceof Error ? err : new Error(String(err)));
          }
          return;
        }
      }

      if (cancelled) return;

      // 1) Madrasah Profile
      unsubs.push(
        onSnapshot(
          doc(db, 'madrasah', 'profile'),
          (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              setMadrasah({
                nama: d.nama || DEFAULT_MADRASAH.nama,
                alamat: d.alamat || DEFAULT_MADRASAH.alamat,
                kepala: d.kepala || DEFAULT_MADRASAH.kepala,
                kepalaIndo: d.kepalaIndo || DEFAULT_MADRASAH.kepalaIndo,
                tahunAjaran: d.tahunAjaran || DEFAULT_MADRASAH.tahunAjaran,
                semester: d.semester || DEFAULT_MADRASAH.semester,
                tglRapot: d.tglRapot || DEFAULT_MADRASAH.tglRapot,
                tglRapotArab: d.tglRapotArab || DEFAULT_MADRASAH.tglRapotArab,
                logoUrl: d.logoUrl || '',
                ttdKepalaUrl: d.ttdKepalaUrl || '',
                kopBaris1: d.kopBaris1 || DEFAULT_MADRASAH.kopBaris1,
                kopBaris2: d.kopBaris2 || DEFAULT_MADRASAH.kopBaris2,
                judulRapot: d.judulRapot || DEFAULT_MADRASAH.judulRapot,
              });
            }
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, 'madrasah/profile');
            } catch (e) {
              setFatalError(e instanceof Error ? e : new Error(String(e)));
            }
          }
        )
      );

      // 2) Mapel (schoolId == 'attahiyyah')
      const mapelQuery = query(collection(db, 'mapel'), where('schoolId', '==', 'attahiyyah'));
      unsubs.push(
        onSnapshot(
          mapelQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Mapel, 'id'>) }))
              .sort((a, b) => a.urutan - b.urutan);
            setMapelList(list);
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, 'mapel');
            } catch (e) {
              setFatalError(e instanceof Error ? e : new Error(String(e)));
            }
          }
        )
      );

      // 3) Kelas (All for Admin, scoped by waliEmail for Wali Kelas)
      const kelasQuery =
        session.role === 'admin'
          ? collection(db, 'kelas')
          : query(collection(db, 'kelas'), where('waliEmail', '==', session.email));

      unsubs.push(
        onSnapshot(
          kelasQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Kelas, 'id'>) }))
              .sort((a, b) => a.nama.localeCompare(b.nama));
            setKelasList(list);
            setSelectedClassId((prev) => {
              if (session.role === 'wali') {
                return list[0]?.id || '';
              }
              if (prev !== 'ALL' && !list.some((k) => k.id === prev)) {
                return list[0]?.id || 'ALL';
              }
              return prev;
            });
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, 'kelas');
            } catch (e) {
              setFatalError(e instanceof Error ? e : new Error(String(e)));
            }
          }
        )
      );

      // 4) Wali Kelas Directory (Admin listens to full list; Wali already listens to self)
      if (session.role === 'admin') {
        unsubs.push(
          onSnapshot(
            collection(db, 'waliKelas'),
            (snap) => {
              const list = snap.docs
                .map((d) => ({ id: d.id, ...(d.data() as Omit<WaliKelas, 'id'>) }))
                .sort((a, b) => a.nama.localeCompare(b.nama));
              setWaliList(list);
            },
            (error) => {
              try {
                handleFirestoreError(error, OperationType.LIST, 'waliKelas');
              } catch (e) {
                setFatalError(e instanceof Error ? e : new Error(String(e)));
              }
            }
          )
        );
      }

      // 5) Santri (All for Admin, strictly scoped by waliEmail for Wali Kelas)
      const santriQuery =
        session.role === 'admin'
          ? collection(db, 'santri')
          : query(collection(db, 'santri'), where('waliEmail', '==', session.email));

      unsubs.push(
        onSnapshot(
          santriQuery,
          (snap) => {
            const list = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Santri, 'id'>) }))
              .sort((a, b) => a.nama.localeCompare(b.nama));
            setSantriList(list);
            setSelectedSantriId((prev) => {
              if (prev && list.some((s) => s.id === prev)) return prev;
              return list[0]?.id || '';
            });
            setDataLoading(false);
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, 'santri');
            } catch (e) {
              setFatalError(e instanceof Error ? e : new Error(String(e)));
            }
          }
        )
      );
    };

    void startSync();

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [session?.uid, session?.role, session?.email, notify]);

  // =========================================================================
  // 3. IN-PAGE PRINT TRIGGER (NO window.open)
  // =========================================================================
  useEffect(() => {
    if (!printJob) return;
    const timer = setTimeout(() => {
      window.print();
    }, 140);
    return () => clearTimeout(timer);
  }, [printJob]);

  const handleGoogleLogin = async (options?: LoginOptions) => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const customParams: Record<string, string> = { prompt: 'select_account' };
      if (options?.loginHint) {
        customParams.login_hint = options.loginHint;
      }
      googleProvider.setCustomParameters(customParams);
      await signInWithPopup(auth, googleProvider);
      notify(
        options?.roleHint === 'wali'
          ? 'Berhasil masuk ke portal Wali Kelas.'
          : 'Berhasil masuk dengan akun Google.'
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Jendela login Google ditutup sebelum selesai.'
          : 'Gagal masuk dengan Google. Silakan coba lagi.';
      setLoginError(msg);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setActiveTab('dashboard');
    setSelectedClassId('ALL');
    setSelectedSantriId('');
    notify('Anda telah keluar dari aplikasi.', 'info');
  };

  const handleNavigate = (tab: AppTab) => {
    // Guard admin-only routes for Wali Kelas
    const adminTabs: AppTab[] = ['kelas', 'wali-kelas', 'mapel', 'pengaturan'];
    if (session?.role !== 'admin' && adminTabs.includes(tab)) {
      return;
    }
    setActiveTab(tab);
  };

  const handleSelectSantriForTab = (santriId: string, tab: AppTab) => {
    setSelectedSantriId(santriId);
    setActiveTab(tab);
  };

  const handlePrintSingleRapot = (santriId: string, size: PrintPaperSize) => {
    setPrintPaperSize(size);
    setPrintJob({ type: 'rapot-single', santriId, paperSize: size });
  };

  const handlePrintMassalRapot = (kelasId: string, size: PrintPaperSize) => {
    setPrintPaperSize(size);
    setPrintJob({ type: 'rapot-massal', kelasId, paperSize: size });
  };

  const handlePrintBiodata = (santriId: string) => {
    setPrintPaperSize('F4');
    setPrintJob({ type: 'biodata', santriId, paperSize: 'F4' });
  };

  // Summary Panel Statistics
  const summaryStats = useMemo(() => {
    const scoped =
      selectedClassId === 'ALL'
        ? santriList
        : santriList.filter((s) => s.kelasId === selectedClassId);
    const total = scoped.length;
    const filled = scoped.filter((s) => {
      const kelasObj = kelasList.find((k) => k.id === s.kelasId);
      return isSantriNilaiComplete(s, getMapelForClass(kelasObj, mapelList));
    }).length;
    const activeKelasObj =
      selectedClassId === 'ALL'
        ? undefined
        : kelasList.find((k) => k.id === selectedClassId);
    const activeMapelCount = activeKelasObj
      ? getMapelForClass(activeKelasObj, mapelList).length
      : mapelList.length;
    const percentage = total > 0 ? Math.round((filled / total) * 100) : 0;
    const dashoffset = 220 - (220 * percentage) / 100;
    return { total, filled, percentage, dashoffset, activeMapelCount };
  }, [santriList, selectedClassId, kelasList, mapelList]);

  // Dynamic @page size for print
  const activePaperSize = printJob?.paperSize || printPaperSize;
  const pageSizeCss = activePaperSize === 'F4' ? '215mm 330mm' : '210mm 297mm';

  // Render Boot Loading State
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F7FA] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border-2 border-emerald-500 border-t-transparent animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Memuat e-Rapot Attahiyyah...</p>
      </div>
    );
  }

  // Render Login Page
  if (!session) {
    return (
      <>
        <LoginView
          onGoogleLogin={handleGoogleLogin}
          loading={loginLoading}
          errorMsg={loginError}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Render Unauthorized / Waiting for Admin Approval
  if (session.role === 'unauthorized') {
    return (
      <>
        <UnauthorizedView
          session={session}
          onLogout={handleLogout}
          onCopyEmail={(email) => {
            void navigator.clipboard?.writeText(email);
            notify('Alamat email disalin ke clipboard.', 'info');
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const hideRightPanel = ['input-nilai', 'biodata', 'cetak-rapot', 'wali-kelas'].includes(
    activeTab
  );

  // Print portal sheets
  const renderPrintPortalContent = () => {
    if (!printJob) return null;

    if (printJob.type === 'biodata') {
      const target = santriList.find((s) => s.id === printJob.santriId);
      if (!target) return null;
      const kelas = kelasList.find((k) => k.id === target.kelasId);
      return (
        <div className="print-sheet-page">
          <BiodataPrintSheet santri={target} kelas={kelas} madrasah={madrasah} />
        </div>
      );
    }

    if (printJob.type === 'rapot-single') {
      const target = santriList.find((s) => s.id === printJob.santriId);
      if (!target) return null;
      const kelas = kelasList.find((k) => k.id === target.kelasId);
      const waliObj = waliList.find(
        (w) => w.kelasId === kelas?.id || (kelas?.waliEmail && w.email === kelas.waliEmail)
      );
      const printHeightClass =
        printJob.paperSize === 'F4' ? 'print-sheet-F4' : 'print-sheet-A4';
      return (
        <div className={`print-sheet-page ${printHeightClass} bg-white`}>
          <RapotSheet
            santri={target}
            kelas={kelas}
            madrasah={madrasah}
            mapelList={mapelList}
            allSantri={santriList}
            waliObj={waliObj}
            paperSize={printJob.paperSize}
          />
        </div>
      );
    }

    // Massal 1 kelas
    const targets = santriList
      .filter((s) => !printJob.kelasId || s.kelasId === printJob.kelasId)
      .sort((a, b) => a.nama.localeCompare(b.nama));
    const printHeightClass =
      printJob.paperSize === 'F4' ? 'print-sheet-F4' : 'print-sheet-A4';
    return targets.map((s) => {
      const kelas = kelasList.find((k) => k.id === s.kelasId);
      const waliObj = waliList.find(
        (w) => w.kelasId === kelas?.id || (kelas?.waliEmail && w.email === kelas.waliEmail)
      );
      return (
        <div key={s.id} className={`print-sheet-page ${printHeightClass} bg-white`}>
          <RapotSheet
            santri={s}
            kelas={kelas}
            madrasah={madrasah}
            mapelList={mapelList}
            allSantri={santriList}
            waliObj={waliObj}
            paperSize={printJob.paperSize}
          />
        </div>
      );
    });
  };

  return (
    <>
      <style>{`@media print { @page { size: ${pageSizeCss}; margin: 15mm; } }`}</style>

      {/* SCREEN WORKSPACE SHELL */}
      <div className="app-shell-screen flex-1 flex h-screen overflow-hidden bg-[#F4F7FA]">
        {/* KOLOM 1: Fixed Left Emerald Icon Rail */}
        <aside className="w-16 bg-[#47B881] flex flex-col items-center justify-between py-4 shrink-0 no-print z-20">
          <div className="flex flex-col items-center gap-2.5">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="w-8 h-px bg-white/25 my-0.5" />

            {(
              [
                ['dashboard', 'Dashboard', LayoutDashboard],
                ['santri', 'Data Santri', Users],
                ['biodata', 'Biodata Santri', UserCheck],
                ['input-nilai', 'Input Nilai (1 Halaman)', FileEdit],
                ['cetak-rapot', 'Cetak Rapot F4', Printer],
              ] as const
            ).map(([tab, title, Icon]) => (
              <button
                key={tab}
                type="button"
                title={title}
                onClick={() => handleNavigate(tab)}
                className={`p-2.5 rounded-xl transition-colors ${
                  activeTab === tab
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-white/85 hover:bg-white/15'
                }`}
              >
                <Icon className="w-5 h-5" />
              </button>
            ))}

            {session.role === 'admin' && (
              <>
                <div className="w-8 h-px bg-white/25 my-0.5" />
                {(
                  [
                    ['kelas', 'Kelola Kelas', Building],
                    ['wali-kelas', 'Atur Wali Kelas', UserCog],
                    ['mapel', 'Mata Pelajaran', BookMarked],
                    ['pengaturan', 'Pengaturan Madrasah', Settings],
                  ] as const
                ).map(([tab, title, Icon]) => (
                  <button
                    key={tab}
                    type="button"
                    title={title}
                    onClick={() => handleNavigate(tab)}
                    className={`p-2.5 rounded-xl transition-colors ${
                      activeTab === tab
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-white/85 hover:bg-white/15'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </button>
                ))}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            title="Keluar"
            className="p-2.5 rounded-xl text-white/85 hover:bg-rose-500 hover:text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </aside>

        {/* KOLOM 2: Secondary White Sidebar */}
        <aside className="w-56 bg-white border-r border-slate-200/80 hidden lg:flex flex-col justify-between shrink-0 no-print z-10">
          <div className="p-4 overflow-y-auto">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 mb-4">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                MD
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-slate-900 text-sm leading-tight truncate">
                  e-Rapot Diniyyah
                </h2>
                <p className="text-[11px] text-slate-500 truncate">Madrasah Attahiyyah</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('input-nilai')}
              className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 mb-4 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Input Nilai</span>
            </button>

            <nav className="space-y-1">
              {(
                [
                  ['dashboard', 'Dashboard', LayoutDashboard],
                  ['santri', 'Data Santri', Users],
                  ['biodata', 'Biodata Santri', UserCheck],
                  ['input-nilai', 'Input Nilai', FileEdit],
                  ['cetak-rapot', 'Cetak Rapot', Printer],
                ] as const
              ).map(([tab, label, Icon]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => handleNavigate(tab)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === tab
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}

              {session.role === 'admin' && (
                <>
                  <div className="pt-4 pb-1 px-3">
                    <p className="text-[11px] font-bold text-slate-400">Panel Admin</p>
                  </div>
                  {(
                    [
                      ['kelas', 'Data Kelas', Building, kelasList.length],
                      ['wali-kelas', 'Atur Wali Kelas', UserCog, waliList.length],
                      ['mapel', 'Mata Pelajaran', BookMarked, mapelList.length],
                      ['pengaturan', 'Pengaturan', Settings, null],
                    ] as const
                  ).map(([tab, label, Icon, count]) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => handleNavigate(tab)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        activeTab === tab
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </span>
                      {count !== null && (
                        <span className="text-[11px] text-slate-400 tabular-nums">{count}</span>
                      )}
                    </button>
                  ))}
                </>
              )}
            </nav>
          </div>

          {/* User Profile Footer */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center gap-2.5">
            {session.photoURL ? (
              <img
                src={session.photoURL}
                alt={session.displayName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {session.displayName.charAt(0)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 truncate">{session.displayName}</p>
              <p className="text-[11px] text-slate-500 truncate">
                {session.role === 'admin' ? 'Administrator' : 'Mudarris Khususi'}
              </p>
            </div>
          </div>
        </aside>

        {/* KOLOM 3: Main Workspace */}
        <main
          className={`flex-1 flex flex-col min-w-0 bg-[#F4F7FA] overflow-y-auto ${
            ['input-nilai', 'cetak-rapot'].includes(activeTab) ? 'lg:overflow-hidden' : ''
          }`}
        >
          {dataLoading ? (
            <div className="p-6 space-y-4">
              <div className="h-12 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="h-32 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
                <div className="h-32 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
                <div className="h-32 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
              </div>
              <div className="h-48 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  session={session}
                  madrasah={madrasah}
                  kelasList={kelasList}
                  mapelList={mapelList}
                  santriList={santriList}
                  selectedClassId={selectedClassId}
                  onSelectClass={setSelectedClassId}
                  onNavigate={handleNavigate}
                  onSelectSantriForTab={handleSelectSantriForTab}
                  onOpenAddSantri={() => setAddSantriOpen(true)}
                  onOpenAddKelas={() => setAddKelasOpen(true)}
                />
              )}
              {activeTab === 'santri' && (
                <SantriView
                  session={session}
                  kelasList={kelasList}
                  mapelList={mapelList}
                  santriList={santriList}
                  selectedClassId={selectedClassId}
                  onSelectClass={setSelectedClassId}
                  onSelectSantriForTab={handleSelectSantriForTab}
                  onOpenAddSantri={() => setAddSantriOpen(true)}
                  onNotify={notify}
                />
              )}
              {activeTab === 'biodata' && (
                <BiodataView
                  santriList={santriList}
                  selectedClassId={selectedClassId}
                  selectedSantriId={selectedSantriId}
                  onSelectSantri={setSelectedSantriId}
                  onOpenAddSantri={() => setAddSantriOpen(true)}
                  onPrintBiodata={handlePrintBiodata}
                  onNotify={notify}
                />
              )}
              {activeTab === 'input-nilai' && (
                <InputNilaiView
                  kelasList={kelasList}
                  santriList={santriList}
                  mapelList={mapelList}
                  selectedClassId={selectedClassId}
                  selectedSantriId={selectedSantriId}
                  onSelectSantri={setSelectedSantriId}
                  onOpenPreviewRapot={(id) => handleSelectSantriForTab(id, 'cetak-rapot')}
                  onNotify={notify}
                />
              )}
              {activeTab === 'cetak-rapot' && (
                <CetakRapotView
                  session={session}
                  madrasah={madrasah}
                  kelasList={kelasList}
                  mapelList={mapelList}
                  santriList={santriList}
                  waliList={waliList}
                  selectedClassId={selectedClassId}
                  selectedSantriId={selectedSantriId}
                  paperSize={printPaperSize}
                  onSelectClass={setSelectedClassId}
                  onSelectSantri={setSelectedSantriId}
                  onChangePaperSize={setPrintPaperSize}
                  onPrintSingle={handlePrintSingleRapot}
                  onPrintMassal={handlePrintMassalRapot}
                />
              )}
              {activeTab === 'kelas' && session.role === 'admin' && (
                <KelasView
                  kelasList={kelasList}
                  mapelList={mapelList}
                  santriList={santriList}
                  waliList={waliList}
                  onNotify={notify}
                />
              )}
              {activeTab === 'wali-kelas' && session.role === 'admin' && (
                <WaliKelasView
                  waliList={waliList}
                  kelasList={kelasList}
                  santriList={santriList}
                  onNotify={notify}
                />
              )}
              {activeTab === 'mapel' && session.role === 'admin' && (
                <MapelView mapelList={mapelList} kelasList={kelasList} onNotify={notify} />
              )}
              {activeTab === 'pengaturan' && session.role === 'admin' && (
                <PengaturanView madrasah={madrasah} onNotify={notify} />
              )}
            </>
          )}
        </main>

        {/* KOLOM 4: Right Summary Panel (Auto-hidden on spacious workspaces) */}
        {!hideRightPanel && (
          <aside className="w-72 bg-white border-l border-slate-200/80 p-5 hidden xl:flex flex-col gap-6 shrink-0 no-print overflow-y-auto">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Ringkasan Nilai</h3>
              <p className="text-xs text-slate-500">Progres Pengisian Kelas</p>
            </div>

            {/* Arc Gauge Progress */}
            <div className="bg-emerald-50/70 rounded-2xl p-5 border border-emerald-100 flex flex-col items-center text-center">
              <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    stroke="#E2E8F0"
                    strokeWidth="10"
                    fill="none"
                    strokeDasharray="220"
                    strokeDashoffset="0"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    stroke="#47B881"
                    strokeWidth="10"
                    fill="none"
                    strokeDasharray="220"
                    strokeDashoffset={summaryStats.dashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums leading-none">
                    {summaryStats.percentage}%
                  </span>
                  <span className="text-[11px] text-emerald-700 font-bold mt-1">Lengkap</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 font-medium mt-3 tabular-nums">
                {summaryStats.filled} dari {summaryStats.total} santri terisi lengkap
              </p>
            </div>

            {/* Statistik Marhalah */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500">Statistik Marhalah</h4>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 tabular-nums">
                      {summaryStats.total} Santri
                    </p>
                    <p className="text-[11px] text-slate-500">Total Terdaftar</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-700">Aktif</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 tabular-nums">
                      {summaryStats.activeMapelCount} Mata Pelajaran
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {selectedClassId === 'ALL' ? 'Master Kategori A–D' : 'Kurikulum Kelas Aktif'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Shortcut Cetak Rapot Massal */}
            <div className="mt-auto bg-emerald-600 text-white p-4 rounded-2xl relative overflow-hidden">
              <h4 className="font-bold text-sm mb-1">Cetak Rapot Massal</h4>
              <p className="text-xs text-emerald-50 mb-3 leading-relaxed">
                Cetak rapot F4/A4 seluruh santri 1 kelas secara langsung.
              </p>
              <button
                type="button"
                onClick={() => handleNavigate('cetak-rapot')}
                className="w-full py-2 bg-white text-emerald-700 font-bold text-xs rounded-xl hover:bg-emerald-50 transition-colors"
              >
                Buka Cetak Rapot &rarr;
              </button>
            </div>
          </aside>
        )}

        {/* Mobile Bottom Nav (<1024px) */}
        <nav className="lg:hidden fixed bottom-2.5 left-3 right-3 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-lg p-1.5 flex justify-around items-center z-40 no-print">
          {(
            [
              ['dashboard', 'Home', LayoutDashboard],
              ['santri', 'Santri', Users],
              ['biodata', 'Biodata', UserCheck],
              ['input-nilai', 'Nilai', FileEdit],
              ['cetak-rapot', 'Rapot', Printer],
            ] as const
          ).map(([tab, label, Icon]) => (
            <button
              key={tab}
              type="button"
              onClick={() => handleNavigate(tab)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl ${
                activeTab === tab ? 'text-emerald-600 font-bold' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px]">{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* DEDICATED IN-PAGE PRINT PORTAL (VISIBLE ONLY IN @media print) */}
      <div id="print-portal-root" aria-hidden="true">
        {renderPrintPortalContent()}
      </div>

      {/* MODALS & TOASTS */}
      <AddSantriModal
        open={addSantriOpen}
        onClose={() => setAddSantriOpen(false)}
        kelasList={kelasList}
        defaultKelasId={selectedClassId}
        mapelList={mapelList}
        onCreated={(id) => setSelectedSantriId(id)}
        onNotify={notify}
      />
      <QuickAddKelasModal
        open={addKelasOpen}
        onClose={() => setAddKelasOpen(false)}
        mapelList={mapelList}
        onNotify={notify}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
