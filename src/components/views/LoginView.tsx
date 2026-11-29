import { BookOpenCheck, Copy, LogOut, Mail, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { useState } from 'react';
import type { UserSession } from '../../types';

export interface LoginOptions {
  loginHint?: string;
  roleHint?: 'admin' | 'wali';
}

interface LoginViewProps {
  onGoogleLogin: (options?: LoginOptions) => Promise<void>;
  loading: boolean;
  errorMsg: string | null;
}

function GoogleLogoSvg() {
  return (
    <svg className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LoginView({ onGoogleLogin, loading, errorMsg }: LoginViewProps) {
  const [activeTab, setActiveTab] = useState<'wali' | 'admin'>('wali');
  const [waliEmail, setWaliEmail] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleWaliSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = waliEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setLocalError('Masukkan alamat email Google Wali Kelas yang valid.');
      return;
    }
    setLocalError(null);
    void onGoogleLogin({ loginHint: cleaned, roleHint: 'wali' });
  };

  const displayError = localError || errorMsg;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-[#F4F7FA] to-emerald-100/50 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-8 relative z-10">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-tr from-emerald-600 to-emerald-400 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25 text-white mb-3.5">
            <BookOpenCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            e-Rapot Attahiyyah
          </h1>
          <p className="font-amiri text-xl font-bold text-emerald-700 mt-1">
            المدرسة الدينية التحية
          </p>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Sistem e-Rapot bilingual real-time Madrasah Diniyyah Attahiyyah.
          </p>
        </div>

        {/* Role Login Tabs: Wali Kelas vs Admin Madrasah */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl mb-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('wali');
              setLocalError(null);
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'wali'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Wali Kelas</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              setLocalError(null);
            }}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'admin'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Madrasah</span>
          </button>
        </div>

        {displayError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {displayError}
          </div>
        )}

        {activeTab === 'wali' ? (
          <form onSubmit={handleWaliSubmit} className="space-y-4">
            <div className="bg-emerald-50/60 border border-emerald-100 rounded-2xl p-3.5 text-xs text-slate-600 space-y-1">
              <p className="font-bold text-emerald-900">
                Login Wali Kelas <span className="font-amiri text-sm">(مدرس خصوصي)</span>
              </p>
              <p className="leading-relaxed">
                Masukkan alamat email Google yang telah didaftarkan Admin pada menu{' '}
                <strong>Atur Wali Kelas</strong> untuk mengakses kelas binaan Anda.
              </p>
            </div>

            <div>
              <label
                htmlFor="wali-email-login"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Email Google Wali Kelas
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="wali-email-login"
                  type="email"
                  required
                  autoComplete="email"
                  value={waliEmail}
                  onChange={(e) => {
                    setWaliEmail(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="contoh: ustadz.irza@gmail.com"
                  className="w-full pl-10 pr-3.5 py-3 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-3"
            >
              <GoogleLogoSvg />
              <span>{loading ? 'Memverifikasi Akun...' : 'Masuk Wali Kelas dengan Google'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="bg-[#F4F7FA] border border-slate-200/80 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5">
              <p className="font-bold text-slate-800">Portal Kepala Madrasah &amp; Admin TU</p>
              <p className="leading-relaxed">
                Masuk dengan akun Google Admin untuk mengelola seluruh kelas, mata pelajaran per
                kelas, akun wali kelas, kop rapot, dan pencetakan rapot massal.
              </p>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void onGoogleLogin({ roleHint: 'admin' })}
              className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-3"
            >
              <GoogleLogoSvg />
              <span>{loading ? 'Menghubungkan ke Google...' : 'Masuk Admin dengan Google'}</span>
            </button>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-slate-100 text-center text-[11px] text-slate-400">
          Madrasah Diniyyah Attahiyyah · Sinkronisasi Real-Time Firebase
        </div>
      </div>
    </div>
  );
}

interface UnauthorizedViewProps {
  session: UserSession;
  onLogout: () => Promise<void>;
  onCopyEmail: (email: string) => void;
}

export function UnauthorizedView({ session, onLogout, onCopyEmail }: UnauthorizedViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopyEmail(session.email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isDeactivated = session.waliRecord?.status === 'Nonaktif';

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-7 text-center space-y-5 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">
            {isDeactivated ? 'Akun Wali Kelas Dinonaktifkan' : 'Menunggu Aktivasi Akses Admin'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isDeactivated
              ? 'Akun Anda saat ini berstatus Nonaktif. Hubungi Kepala Madrasah atau Admin TU untuk mengaktifkan kembali akses kelas Anda.'
              : 'Email Google Anda belum terdaftar sebagai Admin atau Wali Kelas aktif di Madrasah Diniyyah Attahiyyah. Berikan email berikut kepada Admin agar didaftarkan pada menu Atur Wali Kelas.'}
          </p>
        </div>

        <div className="bg-[#F4F7FA] border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold text-slate-800 truncate">
            {session.email}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 text-xs font-semibold rounded-lg transition-colors shrink-0"
          >
            <Copy className="w-3.5 h-3.5 text-emerald-600" />
            <span>{copied ? 'Disalin' : 'Salin'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar & Ganti Akun Google</span>
        </button>
      </div>
    </div>
  );
}
