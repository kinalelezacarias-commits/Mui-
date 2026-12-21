import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem, formatKz } from '../types/store';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, color: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string, color: string) => void;
  onCheckout: () => void;
}

const FREE_SHIPPING_THRESHOLD = 150000;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) => {
  const subtotal = items.reduce((acc, item) => acc + item.priceKz * item.quantity, 0);
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Carrinho de compras">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0A0908]/60 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-[100dvh] w-full max-w-md flex-col bg-[#FBF8F3] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E7DAC4] px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-4 bg-[#0A0908] text-[#FBF8F3]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#D4AE6A] shrink-0" />
                <h2 className="font-display text-lg sm:text-xl font-semibold">O Seu Saco</h2>
                <span className="text-xs text-[#E7DAC4]/80 tabular-nums">
                  ({items.reduce((s, i) => s + i.quantity, 0)})
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#E7DAC4] hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Fechar carrinho"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free shipping banner */}
            {items.length > 0 && (
              <div className="px-6 py-3 bg-[#F3ECDF] border-b border-[#E7DAC4]">
                <p className="text-xs text-[#3E352A] tabular-nums">
                  {remainingForFree === 0 ? (
                    <span className="font-semibold text-[#0A0908]">
                      Parabéns! Tem entrega gratuita para toda Angola.
                    </span>
                  ) : (
                    <>
                      Faltam <strong className="font-semibold text-[#0A0908]">{formatKz(remainingForFree)}</strong> para entrega gratuita.
                    </>
                  )}
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[#E1D2B8] overflow-hidden">
                  <div
                    className="h-full muie-gold-gradient transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Item list */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4 muie-scrollbar">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3ECDF] text-[#9C732F] mb-4">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="font-display text-xl text-[#0A0908]">O seu saco está vazio</p>
                  <p className="mt-1.5 text-sm text-[#6B5D4A] max-w-xs">
                    Explore a nossa coleção feminina e adicione as peças que mais a inspiram.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="muie-gold-gradient mt-6 min-h-[44px] rounded-full px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
                  >
                    Continuar a comprar
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="flex gap-3 sm:gap-4 pb-4 border-b border-[#E7DAC4] last:border-b-0"
                  >
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#EAE0CF]">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className={`h-full w-full object-cover ${item.imagePosition || 'object-center'}`}
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#0A0908] truncate">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[#6B5D4A] mt-0.5">
                            {item.size} · {item.color}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.size, item.color)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8A7D6A] hover:bg-[#6B1D2C]/10 hover:text-[#6B1D2C] transition-colors cursor-pointer"
                          aria-label={`Remover ${item.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                        <div className="inline-flex items-center rounded-lg border border-[#D4C3A3] bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, item.color, -1)}
                            className="flex h-9 w-9 items-center justify-center text-[#0A0908] hover:text-[#B0873E] cursor-pointer"
                            aria-label="Diminuir"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.size, item.color, 1)}
                            className="flex h-9 w-9 items-center justify-center text-[#0A0908] hover:text-[#B0873E] cursor-pointer"
                            aria-label="Aumentar"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#0A0908] tabular-nums">
                          {formatKz(item.priceKz * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-[#E7DAC4] bg-[#F3ECDF] px-4 sm:px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5 sm:space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#5C5040]">Subtotal</span>
                  <span className="text-lg font-bold text-[#0A0908] tabular-nums">
                    {formatKz(subtotal)}
                  </span>
                </div>
                <p className="text-xs text-[#6B5D4A]">
                  Portes de envio para a sua província calculados na finalização.
                </p>
                <button
                  type="button"
                  onClick={onCheckout}
                  className="muie-gold-gradient muie-gold-gradient-hover min-h-[48px] w-full rounded-xl py-3.5 text-sm font-semibold text-[#0A0908] shadow-[0_8px_22px_rgba(201,155,78,0.3)] cursor-pointer transition-all"
                >
                  Finalizar Compra
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
