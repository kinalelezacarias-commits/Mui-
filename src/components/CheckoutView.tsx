import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck, Truck } from 'lucide-react';
import { createOrder } from '../lib/storeService';
import {
  ANGOLA_PROVINCES,
  CartItem,
  formatKz,
  getShippingCostKz,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface CheckoutViewProps {
  items: CartItem[];
  user: User | null;
  onSignIn: () => Promise<void>;
  onBack: () => void;
  onOrderSuccess: (orderNumber: string) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  user,
  onSignIn,
  onBack,
  onOrderSuccess,
}) => {
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('+244 ');
  const [province, setProvince] = useState<string>('Luanda');
  const [municipality, setMunicipality] = useState('Talatona');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('multicaixa_express');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{
    orderNumber: string;
    totalKz: number;
    paymentMethod: PaymentMethod;
    paymentReference: string;
  } | null>(null);

  React.useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  React.useEffect(() => {
    if (province !== 'Luanda' && paymentMethod === 'entrega') {
      setPaymentMethod('multicaixa_express');
    }
  }, [province, paymentMethod]);

  const subtotalKz = items.reduce((s, i) => s + i.priceKz * i.quantity, 0);
  const shippingKz = getShippingCostKz(province, subtotalKz);
  const totalKz = subtotalKz + shippingKz;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (customerName.trim().length < 2) {
      setError('Indique o seu nome completo.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 9) {
      setError('Indique um número de telefone angolano válido (mínimo 9 dígitos, ex: +244 923 000 000).');
      return;
    }
    if (address.trim().length < 5) {
      setError('Indique a morada completa de entrega.');
      return;
    }

    setSubmitting(true);
    try {
      const apiRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.uid || 'guest',
          customerName: customerName.trim(),
          customerEmail: user?.email || '',
          customerPhone: customerPhone.trim(),
          province,
          municipality: municipality.trim() || province,
          address: address.trim(),
          paymentMethod,
          notes: notes.trim(),
          items: items.map((item) => ({
            productId: item.productId,
            title: item.title,
            priceKz: item.priceKz,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
            imageUrl: item.imageUrl,
          })),
        }),
      });

      const apiData = (await apiRes.json().catch(() => ({}))) as {
        order?: {
          orderNumber: string;
          totalKz: number;
          paymentMethod: PaymentMethod;
          paymentReference?: string;
          subtotalKz: number;
          shippingKz: number;
        };
        error?: string;
      };

      if (!apiRes.ok || !apiData.order) {
        setError(apiData.error || 'Não foi possível registar a sua encomenda.');
        return;
      }

      const created = apiData.order;

      // Mirror order to Firestore when user is authenticated with Google
      if (user) {
        try {
          await createOrder({
            orderNumber: created.orderNumber,
            userId: user.uid,
            customerName: customerName.trim(),
            customerEmail: user.email || '',
            customerPhone: customerPhone.trim(),
            province,
            municipality: municipality.trim() || province,
            address: address.trim(),
            paymentMethod,
            paymentReference: created.paymentReference || '',
            subtotalKz: created.subtotalKz,
            shippingKz: created.shippingKz,
            totalKz: created.totalKz,
            items: items.map((item) => ({
              productId: item.productId,
              title: item.title,
              priceKz: item.priceKz,
              quantity: item.quantity,
              size: item.size,
              color: item.color,
              imageUrl: item.imageUrl,
            })),
            notes: notes.trim(),
          });
        } catch {
          // Server order already confirmed
        }
      }

      setConfirmed({
        orderNumber: created.orderNumber,
        totalKz: created.totalKz,
        paymentMethod: created.paymentMethod,
        paymentReference: created.paymentReference || '',
      });
      onOrderSuccess(created.orderNumber);
    } catch {
      setError('Não foi possível registar a sua encomenda. Verifique os dados e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-10 sm:py-16 text-center">
        <div className="rounded-2xl sm:rounded-3xl bg-[#F3ECDF] border border-[#E7DAC4] p-5 sm:p-10 md:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#0A0908] text-[#EBD09B] mb-5">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="text-xs font-semibold tracking-[0.2em] text-[#9C732F] uppercase">
            Encomenda Confirmada
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#0A0908] mt-2">
            Obrigada por escolher a Muié
          </h1>
          <p className="mt-3 text-sm text-[#4D4438]">
            O seu pedido <strong className="font-semibold text-[#0A0908]">{confirmed.orderNumber}</strong> foi registado com sucesso e está a ser preparado pela nossa equipa em Luanda.
          </p>

          <div className="mt-6 rounded-2xl bg-[#FBF8F3] border border-[#E7DAC4] p-4 sm:p-5 text-left space-y-2.5 text-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
              <span className="text-[#6B5D4A]">Método de Pagamento</span>
              <span className="font-semibold text-[#0A0908]">
                {PAYMENT_METHOD_LABELS[confirmed.paymentMethod]}
              </span>
            </div>
            {confirmed.paymentMethod === 'referencia' && (
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <span className="text-[#6B5D4A]">Referência Multicaixa</span>
                <span className="font-semibold text-[#0A0908] tabular-nums break-words">
                  Entidade 00148 · {confirmed.paymentReference}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#E7DAC4]">
              <span className="text-[#6B5D4A]">Total</span>
              <span className="font-bold text-[#0A0908] tabular-nums">
                {formatKz(confirmed.totalKz)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="muie-gold-gradient mt-8 rounded-full px-8 py-3 text-sm font-semibold text-[#0A0908] cursor-pointer"
          >
            Voltar à Loja
          </button>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-4 py-12 sm:py-16 text-center">
        <div className="rounded-2xl sm:rounded-3xl bg-[#F3ECDF] border border-[#E7DAC4] p-6 sm:p-10">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A0908]">
            O seu saco está vazio
          </h1>
          <p className="mt-2.5 text-sm text-[#5C5040]">
            Adicione pelo menos uma peça antes de finalizar a sua encomenda.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="muie-gold-gradient mt-6 min-h-[44px] rounded-full px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
          >
            Voltar à Loja
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="muie-container py-7 sm:py-10">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 sm:mb-6 inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#5C5040] hover:text-[#0A0908] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Continuar a comprar</span>
      </button>

      <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.5rem)] font-semibold text-[#0A0908] mb-6 sm:mb-8 leading-tight">
        Finalizar Encomenda
      </h1>

      {!user && (
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#0A0908] text-[#FBF8F3] p-5 sm:p-6">
          <div>
            <p className="font-display text-lg text-[#EBD09B]">
              Inicie sessão para concluir em segurança
            </p>
            <p className="text-sm text-[#E7DAC4]/80 mt-1">
              Autentique-se com Google para guardar o seu histórico de encomendas e acompanhar cada entrega em Angola.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="muie-gold-gradient rounded-full px-6 py-2.5 text-sm font-semibold text-[#0A0908] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entrar com Google
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-6 lg:gap-8 items-start">
        <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6 rounded-2xl bg-[#F3ECDF]/75 border border-[#E7DAC4] p-4 sm:p-6 md:p-8">
          <h2 className="font-display text-xl font-semibold text-[#0A0908]">
            Dados de Entrega em Angola
          </h2>

          {error && (
            <div className="rounded-xl bg-[#6B1D2C]/10 border border-[#6B1D2C]/30 px-4 py-3 text-sm text-[#6B1D2C]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
                Nome Completo
              </span>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex: Ana Paula Ferreira"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm text-[#0A0908] focus:border-[#B0873E] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
                Telefone / WhatsApp
              </span>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+244 923 000 000"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm text-[#0A0908] focus:border-[#B0873E] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
                Província
              </span>
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm text-[#0A0908] focus:border-[#B0873E] focus:outline-none"
              >
                {ANGOLA_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
                Município / Bairro
              </span>
              <input
                type="text"
                required
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                placeholder="Ex: Talatona, Miramar, Maianga"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm text-[#0A0908] focus:border-[#B0873E] focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
              Morada de Entrega
            </span>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Rua, condomínio, número da porta ou ponto de referência"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm text-[#0A0908] focus:border-[#B0873E] focus:outline-none"
            />
          </label>

          <div className="pt-4 border-t border-[#E7DAC4]">
            <h2 className="font-display text-xl font-semibold text-[#0A0908] mb-3">
              Método de Pagamento
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => {
                const disabled = method === 'entrega' && province !== 'Luanda';
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    disabled={disabled}
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[48px] rounded-xl border px-4 py-3 text-left text-sm transition-all cursor-pointer ${
                      disabled
                        ? 'opacity-45 cursor-not-allowed bg-[#EAE0CF] border-[#DFD1B8]'
                        : active
                        ? 'bg-[#0A0908] text-[#EBD09B] border-[#0A0908] font-semibold'
                        : 'bg-[#FBF8F3] text-[#0A0908] border-[#D4C3A3] hover:border-[#B0873E]'
                    }`}
                  >
                    {PAYMENT_METHOD_LABELS[method]}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
              Observações (opcional)
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Horário preferencial de entrega ou nota especial..."
              className="mt-1.5 w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm text-[#0A0908] focus:border-[#B0873E] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="muie-gold-gradient muie-gold-gradient-hover min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold text-[#0A0908] shadow-[0_10px_24px_rgba(201,155,78,0.3)] cursor-pointer disabled:opacity-60"
          >
            <Lock className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">
              {submitting ? 'A registar encomenda...' : `Confirmar Pedido · ${formatKz(totalKz)}`}
            </span>
          </button>
        </form>

        {/* Summary Card */}
        <aside className="rounded-2xl bg-[#FBF8F3] border border-[#E7DAC4] p-6 space-y-4 lg:sticky lg:top-28">
          <h2 className="font-display text-xl font-semibold text-[#0A0908]">Resumo do Pedido</h2>
          <div className="divide-y divide-[#EFE6D5]">
            {items.map((item) => (
              <div key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-3 py-3">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-[#EAE0CF]">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className={`h-full w-full object-cover ${item.imagePosition || 'object-center'}`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#0A0908] truncate">{item.title}</p>
                  <p className="text-xs text-[#6B5D4A]">
                    {item.size} · {item.color} · Qtd {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#0A0908] tabular-nums shrink-0">
                  {formatKz(item.priceKz * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E7DAC4] text-sm">
            <div className="flex justify-between text-[#5C5040]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatKz(subtotalKz)}</span>
            </div>
            <div className="flex justify-between text-[#5C5040]">
              <span>Entrega ({province})</span>
              <span className="tabular-nums">
                {shippingKz === 0 ? 'Grátis' : formatKz(shippingKz)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#0A0908] pt-2 border-t border-[#E7DAC4]">
              <span>Total</span>
              <span className="tabular-nums">{formatKz(totalKz)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2 text-xs text-[#6B5D4A]">
            <p className="inline-flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#9C732F]" />
              Envio expresso para as 18 províncias de Angola
            </p>
            <p className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#9C732F]" />
              Compra protegida e atendimento dedicado
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
};
