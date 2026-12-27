import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kendala tak terduga saat memuat tampilan.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info.componentStack);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyMessage = 'Terjadi kendala teknis saat memproses data aplikasi.';
      if (this.state.errorMessage.includes('PERMISSION_DENIED') || this.state.errorMessage.includes('insufficient permissions')) {
        friendlyMessage =
          'Akses data ditolak oleh aturan keamanan server. Pastikan sesi akun Anda masih aktif dan coba lagi.';
      } else if (this.state.errorMessage.includes('Quota exceeded')) {
        friendlyMessage =
          'Kuota harian layanan penyimpanan sementara telah tercapai. Simulasi mandiri tetap dapat digunakan di browser Anda.';
      }

      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
            <p className="text-xs font-mono text-amber-700 mb-2">Pemulihan Sesi Aplikasi</p>
            <h1 className="text-xl font-bold text-[#0F2744] mb-3">
              Tampilan mengalami gangguan sementara
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2744] rounded-lg hover:bg-[#17375E] transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
