import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Phone, Shield, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, phone: string) => void;
  onGoogleSignIn: () => Promise<void>;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  open,
  onClose,
  onAuthenticated,
  onGoogleSignIn,
}) => {
  const [mode, setMode] = useState<'loading' | 'env' | 'claimed' | 'setup'>('loading');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setPassword('');
    setMode('loading');

    const loadStatus = async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (!res.ok) throw new Error('status error');
        const data = (await res.json()) as { mode?: 'env' | 'claimed' | 'setup' };
        setMode(data.mode || 'env');
      } catch {
        setMode('env');
      }
    };
    void loadStatus();
  }, [open]);

  if (!open) return null;

  const isSetup = mode === 'setup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password }),
      });
      const data = (await res.json()) as { token?: string; phone?: string; error?: string };

      if (!res.ok || !data.token) {
        setError(data.error || 'Não foi possível validar o acesso.');
        return;
      }

      onAuthenticated(data.token, data.phone || phone);
      setPhone('');
      setPassword('');
      onClose();
    } catch {
      setError('Erro de ligação ao servidor. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060504]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Acesso à Área Administrativa MUIÉ"
    >
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#0D0B09] text-[#FBF8F3] border border-[#D4AE6A]/35 p-5 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.85)] muie-scrollbar">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 flex h-9 w-9 items-center justify-center rounded-full text-[#E7DAC4]/70 hover:bg-white/10 hover:text-[#EBD09B] transition-colors cursor-pointer"
          aria-label="Fechar janela de administração"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="light" />
          <div className="mt-5 inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-[#D4AE6A] uppercase">
            <Shield className="h-3.5 w-3.5" />
            <span>Área Administrativa</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mt-1.5">
            {isSetup ? 'Ativar Acesso da Proprietária' : 'Iniciar Sessão'}
          </h2>
          <p className="mt-2 text-xs text-[#E7DAC4]/75 leading-relaxed max-w-sm">
            {isSetup
              ? 'Defina o número de telefone e a palavra-passe da administradora para proteger o painel. Para persistir entre reinícios, configure também ADMIN_PHONE e ADMIN_PASSWORD em Settings → Secrets.'
              : 'Introduza o seu número de telefone e palavra-passe para gerir produtos, preços, stock e encomendas da MUIÉ.'}
          </p>
        </div>

        {mode === 'loading' ? (
          <div className="py-10 text-center text-sm text-[#E7DAC4]/70">
            A verificar segurança...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl bg-[#6B1D2C]/30 border border-[#D95C6E]/45 px-4 py-2.5 text-xs text-[#FFD6DC]">
                {error}
              </div>
            )}

            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E7DAC4]/85">
                Número de Telefone
              </span>
              <div className="relative mt-1.5">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D4AE6A]" />
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ex: 9XXXXXXXX"
                  className="min-h-[44px] w-full rounded-xl border border-[#362E22] bg-[#181410] py-2.5 pl-10 pr-4 text-base sm:text-sm text-[#FBF8F3] placeholder:text-[#7E7260] focus:border-[#D4AE6A] focus:outline-none tabular-nums"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E7DAC4]/85">
                Palavra-passe
              </span>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#D4AE6A]" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetup ? 'Mínimo 8 caracteres' : '••••••••'}
                  className="min-h-[44px] w-full rounded-xl border border-[#362E22] bg-[#181410] py-2.5 pl-10 pr-12 text-base sm:text-sm text-[#FBF8F3] placeholder:text-[#7E7260] focus:border-[#D4AE6A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center text-[#9C907D] hover:text-[#EBD09B] cursor-pointer"
                  aria-label={showPass ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="muie-add-btn mt-2 min-h-[46px] w-full rounded-xl py-3 text-sm font-bold text-[#0A0908] shadow-[0_10px_28px_rgba(212,174,106,0.35)] cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'A validar...'
                : isSetup
                ? 'Ativar e Entrar no Painel'
                : 'Entrar no Painel Admin'}
            </button>
          </form>
        )}

        <div className="mt-5 pt-5 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={() => {
              onClose();
              void onGoogleSignIn();
            }}
            className="text-xs font-medium text-[#E7DAC4]/75 hover:text-[#EBD09B] transition-colors cursor-pointer"
          >
            Ou entrar como proprietária através do Google
          </button>
        </div>
      </div>
    </div>
  );
};
