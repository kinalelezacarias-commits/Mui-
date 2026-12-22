import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || '',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('MUIÉ ErrorBoundary:', error, info);
  }

  private handleResetAndReload = () => {
    try {
      window.localStorage.removeItem('muie_cart_v1');
      window.localStorage.removeItem('muie_stars_enabled_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0A0908] px-6 text-center text-[#FBF8F3]">
          <h1 className="font-display text-3xl font-semibold text-[#EBD09B]">
            Muié — Moda que inspira.
          </h1>
          <p className="mt-3 max-w-md text-sm text-[#E7DAC4]/80">
            Ocorreu um erro inesperado ao abrir a loja. Clique abaixo para recarregar de forma limpa.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="muie-gold-gradient min-h-[44px] rounded-full px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
            >
              Recarregar Página
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="min-h-[44px] rounded-full border border-[#D4AE6A]/45 px-6 py-2.5 text-sm font-medium text-[#EBD09B] hover:bg-white/5 cursor-pointer"
            >
              Limpar cache e abrir
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
