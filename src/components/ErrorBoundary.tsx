import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
  details?: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = 'Terjadi gangguan saat memuat atau menyinkronkan data.';
    let details = error.message;

    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        if (parsed.error.toLowerCase().includes('permission')) {
          message = 'Akses ditolak oleh aturan keamanan database Firestore.';
        } else if (parsed.error.toLowerCase().includes('quota')) {
          message = 'Kuota harian Firestore telah tercapai. Silakan coba kembali besok.';
        } else {
          message = parsed.error;
        }
        details = `${parsed.operationType || 'operasi'} · ${parsed.path || '-'}`;
      }
    } catch {
      // Keep original error message
    }

    return { hasError: true, message, details };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F7FA] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">Terjadi Kendala Sistem</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{this.state.message}</p>
              {this.state.details && (
                <p className="text-xs font-mono text-slate-400 break-all pt-1">{this.state.details}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Muat Ulang Aplikasi</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
