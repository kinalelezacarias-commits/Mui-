import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Heart, ShoppingCart } from 'lucide-react';
import { formatKz, Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isFavorite,
  onToggleFavorite,
  onQuickAdd,
  onOpenProduct,
}) => {
  const [justAdded, setJustAdded] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const hasDiscount =
    Boolean(product.onSale) &&
    typeof product.discountPercent === 'number' &&
    product.discountPercent > 0;

  const handleAddClick = () => {
    if (product.stock <= 0) return;
    if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    onQuickAdd(product);
    setJustAdded(true);
    setBurstKey((k) => k + 1);
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1250);
  };

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="group muie-glass-card flex flex-col overflow-hidden rounded-2xl border border-[#DFCCA8]/80 shadow-[0_10px_28px_rgba(10,9,8,0.06)] transition-shadow duration-300 hover:border-[#D4AE6A] hover:shadow-[0_18px_40px_rgba(184,139,62,0.18)]"
    >
      {/* Image area */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EAE0CF]">
        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AE6A] cursor-pointer"
          aria-label={`Ver detalhes de ${product.title}`}
        >
          <SafeImage
            src={product.imageUrl}
            alt={product.title}
            fallbackTitle={product.title}
            className={`h-full w-full object-cover ${
              product.imagePosition || 'object-center'
            } transition-transform duration-500 ease-out group-hover:scale-[1.05]`}
          />
        </button>

        {/* Single subtle discount mark */}
        {hasDiscount && (
          <span className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 rounded-full bg-[#0A0908] px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold tracking-tight text-[#EBD09B] tabular-nums shadow-md">
            -{product.discountPercent}%
          </span>
        )}
        {!hasDiscount && product.isNew && (
          <span className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 rounded-full bg-[#0A0908]/88 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-medium text-[#FBF8F3] shadow-md">
            Novo
          </span>
        )}

        {/* Favorite toggle with spring pop */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.82 }}
          whileHover={{ scale: 1.08 }}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product);
          }}
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 flex h-9 w-9 sm:h-9 sm:w-9 items-center justify-center rounded-full backdrop-blur-sm transition-colors cursor-pointer shadow-sm ${
            isFavorite
              ? 'bg-[#0A0908] text-[#EBD09B]'
              : 'bg-[#FBF8F3]/90 text-[#0A0908] hover:bg-[#0A0908] hover:text-[#EBD09B]'
          }`}
          aria-label={
            isFavorite
              ? `Remover ${product.title} dos favoritos`
              : `Adicionar ${product.title} aos favoritos`
          }
        >
          <Heart className="h-4 w-4" fill={isFavorite ? 'currentColor' : 'none'} />
        </motion.button>
      </div>

      {/* Product copy */}
      <div className="flex flex-1 flex-col p-3 sm:p-4 min-w-0">
        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="text-left focus:outline-none cursor-pointer min-w-0"
        >
          <h3 className="text-[13.5px] sm:text-[15px] font-semibold leading-snug text-[#0A0908] line-clamp-2 sm:line-clamp-1 group-hover:text-[#9C732F] transition-colors">
            {product.title}
          </h3>
        </button>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums min-w-0">
          <span className="text-[14.5px] sm:text-[16px] font-bold text-[#0A0908]">
            {formatKz(product.priceKz)}
          </span>
          {hasDiscount && product.originalPriceKz && product.originalPriceKz > product.priceKz && (
            <span className="text-[11.5px] sm:text-[13px] text-[#7A6E5C] line-through">
              {formatKz(product.originalPriceKz)}
            </span>
          )}
        </div>

        {/* Luxury Liquid-Gold Animated "Adicionar" Button with Golden Sparkle Burst */}
        <div className="relative mt-auto pt-3 sm:pt-4">
          <AnimatePresence>
            {justAdded && (
              <div
                key={`burst-${burstKey}`}
                className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
              >
                {BURST_ANGLES.map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const dx = Math.cos(rad) * 44;
                  const dy = Math.sin(rad) * 26;
                  return (
                    <motion.span
                      key={deg}
                      className="absolute h-2 w-2 rounded-full bg-[#F5D68E] shadow-[0_0_8px_#D4AE6A]"
                      initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                      animate={{ x: dx, y: dy, scale: 0, opacity: 0 }}
                      transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
                    />
                  );
                })}
              </div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={handleAddClick}
            disabled={product.stock <= 0}
            className={`relative z-10 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 sm:gap-2 rounded-xl py-2.5 px-2.5 sm:px-4 text-[13px] sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
              product.stock <= 0
                ? 'bg-[#E3D8C6] text-[#7A6E5C] cursor-not-allowed'
                : justAdded
                ? 'muie-add-btn-success'
                : 'muie-add-btn text-[#0A0908] shadow-[0_6px_18px_rgba(201,155,78,0.34)]'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {justAdded ? (
                <motion.span
                  key="added"
                  initial={{ scale: 0.75, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="inline-flex items-center gap-1.5 sm:gap-2"
                >
                  <Check className="h-4 w-4 text-[#EBD09B] shrink-0" />
                  <span>Adicionado!</span>
                </motion.span>
              ) : (
                <motion.span
                  key="add"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex items-center gap-1.5 sm:gap-2"
                >
                  <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span>{product.stock <= 0 ? 'Esgotado' : 'Adicionar'}</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </motion.article>
  );
};
