import React, { useMemo } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { AVAILABLE_COLORS, AVAILABLE_SIZES, CATEGORIES } from '../data/catalog';
import { CategorySlug, formatKz, Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogViewProps {
  products: Product[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: CategorySlug | 'all';
  onSelectCategory: (cat: CategorySlug | 'all') => void;
  onlyNew: boolean;
  onToggleNew: () => void;
  onlySale: boolean;
  onToggleSale: () => void;
  selectedSize: string;
  onSelectSize: (size: string) => void;
  selectedColor: string;
  onSelectColor: (color: string) => void;
  maxPriceKz: number;
  onMaxPriceChange: (price: number) => void;
  sortBy: 'destaques' | 'menor' | 'maior' | 'novos';
  onSortChange: (sort: 'destaques' | 'menor' | 'maior' | 'novos') => void;
  favoriteIds: Set<string>;
  onToggleFavorite: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onClearFilters: () => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  products,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  onlyNew,
  onToggleNew,
  onlySale,
  onToggleSale,
  selectedSize,
  onSelectSize,
  selectedColor,
  onSelectColor,
  maxPriceKz,
  onMaxPriceChange,
  sortBy,
  onSortChange,
  favoriteIds,
  onToggleFavorite,
  onQuickAdd,
  onOpenProduct,
  onClearFilters,
}) => {
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const dynamicMaxPrice = useMemo(() => {
    const highest = products.reduce((max, p) => (p.priceKz > max ? p.priceKz : max), 150000);
    return Math.ceil(highest / 10000) * 10000;
  }, [products]);

  const effectiveMaxPrice = Math.min(maxPriceKz, dynamicMaxPrice);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
        if (onlyNew && !p.isNew) return false;
        if (onlySale && !p.onSale) return false;
        if (selectedSize && !p.sizes.includes(selectedSize)) return false;
        if (selectedColor && !p.colors.some((c) => c.toLowerCase() === selectedColor.toLowerCase())) {
          return false;
        }
        if (effectiveMaxPrice < dynamicMaxPrice && p.priceKz > effectiveMaxPrice) return false;
        if (q) {
          const hay = `${p.title} ${p.description} ${p.category} ${p.material || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'menor') return a.priceKz - b.priceKz;
        if (sortBy === 'maior') return b.priceKz - a.priceKz;
        if (sortBy === 'novos') return Number(b.isNew) - Number(a.isNew);
        return Number(b.featured) - Number(a.featured);
      });
  }, [
    products,
    searchQuery,
    selectedCategory,
    onlyNew,
    onlySale,
    selectedSize,
    selectedColor,
    effectiveMaxPrice,
    dynamicMaxPrice,
    sortBy,
  ]);

  const activeCategoryLabel =
    selectedCategory === 'all'
      ? onlySale
        ? 'Promoções'
        : onlyNew
        ? 'Novidades'
        : 'Toda a Coleção'
      : CATEGORIES.find((c) => c.slug === selectedCategory)?.label || 'Catálogo';

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    onlyNew ||
    onlySale ||
    Boolean(selectedSize) ||
    Boolean(selectedColor) ||
    Boolean(searchQuery.trim()) ||
    effectiveMaxPrice < dynamicMaxPrice;

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-xs font-semibold tracking-[0.14em] text-[#5C5040] uppercase mb-3">
          Categorias
        </h3>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#0A0908] text-[#EBD09B] font-medium'
                : 'text-[#3A3228] hover:bg-[#EFE6D5]'
            }`}
          >
            Todas as Peças
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => onSelectCategory(cat.slug)}
              className={`text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#0A0908] text-[#EBD09B] font-medium'
                  : 'text-[#3A3228] hover:bg-[#EFE6D5]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Coleções especiais */}
      <div className="pt-5 border-t border-[#E7DAC4]">
        <h3 className="text-xs font-semibold tracking-[0.14em] text-[#5C5040] uppercase mb-3">
          Coleção
        </h3>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2.5 text-sm text-[#2C261E] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyNew}
              onChange={onToggleNew}
              className="h-4 w-4 rounded border-[#CBB99B] accent-[#0A0908]"
            />
            <span>Apenas Novidades</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-[#2C261E] cursor-pointer">
            <input
              type="checkbox"
              checked={onlySale}
              onChange={onToggleSale}
              className="h-4 w-4 rounded border-[#CBB99B] accent-[#0A0908]"
            />
            <span>Em Promoção</span>
          </label>
        </div>
      </div>

      {/* Size filter */}
      <div className="pt-5 border-t border-[#E7DAC4]">
        <h3 className="text-xs font-semibold tracking-[0.14em] text-[#5C5040] uppercase mb-3">
          Tamanho
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {AVAILABLE_SIZES.slice(0, 10).map((size) => {
            const active = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onSelectSize(active ? '' : size)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0A0908] text-[#EBD09B] border-[#0A0908]'
                    : 'bg-[#FBF8F3] text-[#2C261E] border-[#DFD1B8] hover:border-[#B0873E]'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Color filter */}
      <div className="pt-5 border-t border-[#E7DAC4]">
        <h3 className="text-xs font-semibold tracking-[0.14em] text-[#5C5040] uppercase mb-3">
          Cor
        </h3>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_COLORS.map((col) => {
            const active = selectedColor === col.name;
            return (
              <button
                key={col.name}
                type="button"
                onClick={() => onSelectColor(active ? '' : col.name)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0A0908] text-[#EBD09B] border-[#0A0908]'
                    : 'bg-[#FBF8F3] text-[#2C261E] border-[#DFD1B8] hover:border-[#B0873E]'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: col.hex }}
                />
                <span>{col.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Max price */}
      <div className="pt-5 border-t border-[#E7DAC4]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold tracking-[0.14em] text-[#5C5040] uppercase">
            Preço Máximo
          </h3>
          <span className="text-xs font-semibold text-[#0A0908] tabular-nums">
            {effectiveMaxPrice >= dynamicMaxPrice ? 'Sem limite' : formatKz(effectiveMaxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={dynamicMaxPrice}
          step={5000}
          value={effectiveMaxPrice}
          onChange={(e) => onMaxPriceChange(Number(e.target.value))}
          className="w-full accent-[#B0873E] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-[#7A6E5C] tabular-nums mt-1">
          <span>0 Kz</span>
          <span>{formatKz(dynamicMaxPrice)}</span>
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={() => {
            onClearFilters();
            setMobileFiltersOpen(false);
          }}
          className="w-full rounded-lg border border-[#0A0908] py-2 text-xs font-semibold text-[#0A0908] hover:bg-[#0A0908] hover:text-[#EBD09B] transition-colors cursor-pointer"
        >
          Limpar Filtros
        </button>
      )}
    </div>
  );

  return (
    <section className="muie-container py-7 sm:py-10">
      {/* Header row */}
      <div className="flex flex-col gap-4 border-b border-[#E7DAC4] pb-5 sm:pb-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-medium tracking-[0.18em] text-[#9C732F] uppercase">
            Coleção MUIÉ Angola
          </p>
          <h1 className="font-display text-[clamp(1.75rem,4vw,2.5rem)] font-semibold text-[#0A0908] mt-1 leading-tight">
            {activeCategoryLabel}
          </h1>
          <p className="text-sm text-[#5C5040] mt-1 tabular-nums">
            {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'peça encontrada' : 'peças encontradas'}
            {searchQuery.trim() ? ` para “${searchQuery.trim()}”` : ''}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex lg:hidden min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-lg border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2 text-sm font-medium text-[#0A0908] cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span>Filtros</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) =>
              onSortChange(e.target.value as 'destaques' | 'menor' | 'maior' | 'novos')
            }
            aria-label="Ordenar produtos"
            className="min-h-[44px] flex-1 sm:flex-none min-w-[170px] rounded-lg border border-[#D4C3A3] bg-[#FBF8F3] px-3.5 py-2 text-base sm:text-sm text-[#0A0908] focus:border-[#B0873E] focus:outline-none cursor-pointer"
          >
            <option value="destaques">Ordenar: Destaques</option>
            <option value="novos">Ordenar: Novidades</option>
            <option value="menor">Preço: Menor para Maior</option>
            <option value="maior">Preço: Maior para Menor</option>
          </select>
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-6 sm:mt-8 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 lg:gap-8 items-start">
        {/* Desktop Filters */}
        <aside className="hidden lg:block sticky top-28 rounded-2xl bg-[#F3ECDF]/75 border border-[#E7DAC4] p-5">
          {filterPanelContent}
        </aside>

        {/* Product Grid */}
        <div className="min-w-0">
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#E7DAC4] bg-[#F3ECDF]/60 px-5 sm:px-6 py-14 sm:py-16 text-center">
              <p className="font-display text-xl text-[#0A0908]">
                Nenhuma peça corresponde à sua pesquisa.
              </p>
              <p className="mt-2 text-sm text-[#5C5040]">
                Ajuste os filtros ou explore toda a coleção feminina Muié.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onClearFilters();
                  }}
                  className="muie-gold-gradient min-h-[44px] rounded-full px-6 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
                >
                  Ver toda a coleção
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorite={favoriteIds.has(product.id)}
                  onToggleFavorite={onToggleFavorite}
                  onQuickAdd={onQuickAdd}
                  onOpenProduct={onOpenProduct}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 flex h-[100dvh] w-80 max-w-[88vw] flex-col bg-[#FBF8F3] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto shadow-2xl muie-scrollbar">
            <div className="flex items-center justify-between pb-4 border-b border-[#E7DAC4] mb-5">
              <h2 className="font-display text-xl font-semibold text-[#0A0908]">
                Filtrar Coleção
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#EFE6D5] cursor-pointer"
                aria-label="Fechar filtros"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}
    </section>
  );
};
