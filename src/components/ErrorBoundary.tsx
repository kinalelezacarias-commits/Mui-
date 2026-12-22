import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0A0908] px-6 text-center text-[#FBF8F3]">
          <h1 className="font-display text-3xl font-semibold text-[#EBD09B]">
            Muié — Moda que inspira.
          </h1>
          <p className="mt-3 max-w-md text-sm text-[#E7DAC4]/80">
            Ocorreu um erro inesperado. Recarregue a página para continuar a sua experiência na nossa loja.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="muie-gold-gradient mt-6 rounded-full px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
          >
            Recarregar Página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
