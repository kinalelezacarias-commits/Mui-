import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { formatKz, Product } from '../types/store';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  isFavorite: boolean;
  onBack: () => void;
  onAddToCart: (product: Product, size: string, color: string, quantity: number) => void;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  favoriteIds: Set<string>;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  relatedProducts,
  isFavorite,
  onBack,
  onAddToCart,
  onToggleFavorite,
  onOpenProduct,
  onQuickAdd,
  favoriteIds,
}) => {
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Preto');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  React.useEffect(() => {
    setSelectedSize(product.sizes[0] || 'M');
    setSelectedColor(product.colors[0] || 'Preto');
    setQuantity(1);
  }, [product.id, product.sizes, product.colors]);

  const categoryLabel =
    CATEGORIES.find((c) => c.slug === product.category)?.label || product.category;

  const hasDiscount =
    Boolean(product.onSale) &&
    typeof product.discountPercent === 'number' &&
    product.discountPercent > 0;

  const handleAdd = () => {
    onAddToCart(product, selectedSize, selectedColor, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#5C5040] hover:text-[#0A0908] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Voltar ao catálogo</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] gap-8 lg:gap-12 items-start">
        {/* Sticky Left Gallery */}
        <div className="lg:sticky lg:top-28 overflow-hidden rounded-3xl bg-[#EAE0CF] border border-[#E7DAC4]">
          <div className="relative aspect-[3/4] w-full">
            <SafeImage
              src={product.imageUrl}
              alt={product.title}
              fallbackTitle={product.title}
              className={`h-full w-full object-cover ${product.imagePosition || 'object-center'}`}
            />
            {hasDiscount && (
              <span className="absolute top-4 left-4 rounded-full bg-[#0A0908] px-3 py-1 text-xs font-semibold text-[#EBD09B] tabular-nums">
                -{product.discountPercent}%
              </span>
            )}
          </div>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-xs text-[#7A6E5C] uppercase tracking-[0.16em]">
            <span>Muié</span>
            <span aria-hidden="true">·</span>
            <span>{categoryLabel}</span>
            {product.isNew && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#9C732F] font-semibold">Novidade</span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A0908] mt-2 leading-tight">
            {product.title}
          </h1>

          <div className="mt-4 flex items-baseline gap-3 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-[#0A0908]">
              {formatKz(product.priceKz)}
            </span>
            {hasDiscount && product.originalPriceKz && product.originalPriceKz > product.priceKz && (
              <span className="text-lg text-[#8A7D6A] line-through">
                {formatKz(product.originalPriceKz)}
              </span>
            )}
          </div>

          <p className="mt-5 text-[15px] leading-relaxed text-[#3E352A] max-w-prose">
            {product.description}
          </p>

          {product.material && (
            <p className="mt-3 text-sm text-[#6B5D4A]">
              <strong className="font-semibold text-[#0A0908]">Composição:</strong>{' '}
              {product.material}
            </p>
          )}

          {/* Size selector */}
          <div className="mt-7 pt-6 border-t border-[#E7DAC4]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#4D4438]">
                Tamanho
              </span>
              <span className="text-xs text-[#7A6E5C]">
                {product.stock > 0 ? `${product.stock} unidades em stock` : 'Temporariamente esgotado'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] px-4 py-2.5 rounded-xl text-sm font-medium border transition-all cursor-pointer ${
                    selectedSize === size
                      ? 'bg-[#0A0908] text-[#EBD09B] border-[#0A0908]'
                      : 'bg-[#FBF8F3] text-[#0A0908] border-[#DFD1B8] hover:border-[#B0873E]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Color selector */}
          <div className="mt-6">
            <span className="block text-xs font-semibold tracking-[0.14em] uppercase text-[#4D4438] mb-3">
              Cor: <span className="text-[#0A0908] normal-case tracking-normal font-semibold">{selectedColor}</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all cursor-pointer ${
                    selectedColor === color
                      ? 'bg-[#0A0908] text-[#EBD09B] border-[#0A0908]'
                      : 'bg-[#FBF8F3] text-[#0A0908] border-[#DFD1B8] hover:border-[#B0873E]'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Actions */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <div className="inline-flex items-center justify-between rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-2 h-12 sm:w-32 shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 text-[#0A0908] hover:text-[#B0873E] cursor-pointer"
                aria-label="Diminuir quantidade"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="p-2 text-[#0A0908] hover:text-[#B0873E] cursor-pointer"
                aria-label="Aumentar quantidade"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={product.stock <= 0}
              className={`flex-1 inline-flex h-12 items-center justify-center gap-2.5 rounded-xl px-6 text-sm font-semibold cursor-pointer whitespace-nowrap ${
                product.stock <= 0
                  ? 'bg-[#E3D8C6] text-[#7A6E5C] cursor-not-allowed'
                  : addedFeedback
                  ? 'muie-add-btn-success'
                  : 'muie-add-btn text-[#0A0908] shadow-[0_10px_26px_rgba(201,155,78,0.4)]'
              }`}
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Adicionado ao carrinho</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  <span>{product.stock <= 0 ? 'Esgotado' : 'Adicionar ao Carrinho'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(product)}
              className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border transition-all cursor-pointer shrink-0 ${
                isFavorite
                  ? 'bg-[#0A0908] text-[#D4AE6A] border-[#0A0908]'
                  : 'bg-[#FBF8F3] text-[#0A0908] border-[#D4C3A3] hover:border-[#0A0908]'
              }`}
              aria-label={isFavorite ? 'Remover dos favoritos' : 'Guardar nos favoritos'}
            >
              <Heart className="h-5 w-5" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Angola Delivery & Security assurances */}
          <div className="mt-8 space-y-3 rounded-2xl bg-[#F3ECDF] border border-[#E7DAC4] p-5">
            <div className="flex items-start gap-3">
              <Truck className="h-5 w-5 text-[#9C732F] shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-[#0A0908]">Entrega Rápida em Toda Angola</p>
                <p className="text-[#5C5040]">
                  Luanda em 24h úteis (3.500 Kz). Restantes províncias 2–4 dias (7.500 Kz). Grátis acima de 150.000 Kz.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-3 border-t border-[#E0D1B8]">
              <ShieldCheck className="h-5 w-5 text-[#9C732F] shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-[#0A0908]">Pagamento Seguro e Nacional</p>
                <p className="text-[#5C5040]">
                  Multicaixa Express, Referência, Transferência Bancária (IBAN) ou pagamento na entrega em Luanda.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <div className="mt-16 pt-12 border-t border-[#E7DAC4]">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A0908] mb-6">
            Também pode gostar
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.slice(0, 4).map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                isFavorite={favoriteIds.has(item.id)}
                onToggleFavorite={onToggleFavorite}
                onQuickAdd={onQuickAdd}
                onOpenProduct={onOpenProduct}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
