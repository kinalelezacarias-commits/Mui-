import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AVAILABLE_COLORS,
  AVAILABLE_SIZES,
  CATEGORIES,
  MEDIA,
} from '../data/catalog';
import {
  deleteProduct as deleteFirestoreProduct,
  fetchAllCustomers,
  fetchAllOrders,
  fetchSubscribers,
  saveProduct as saveFirestoreProduct,
  seedInitialCatalog,
  updateOrderStatus as updateFirestoreOrderStatus,
} from '../lib/storeService';
import {
  CategorySlug,
  formatKz,
  NewsletterSubscriber,
  Order,
  ORDER_STATUS_LABELS,
  OrderStatus,
  Product,
  UserProfile,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface AdminDashboardProps {
  products: Product[];
  adminToken: string | null;
  onRefreshProducts: () => Promise<void>;
  onAdminLogout: () => void;
  onBack: () => void;
}

const IMAGE_PRESETS = [
  { label: 'Vestido Bordô', url: MEDIA.dressBurgundy },
  { label: 'Blusa Marfim', url: MEDIA.blouseIvory },
  { label: 'Fato Champagne', url: MEDIA.suitChampagne },
  { label: 'Veludo Noir', url: MEDIA.welcomeLeft },
  { label: 'Gala Champagne', url: MEDIA.welcomeRight },
  { label: 'Campanha Atelier', url: MEDIA.heroLuxuryAtelier },
  { label: 'Campanha Noir', url: MEDIA.heroCampaign },
];

function parseKzInput(raw: string): number {
  const stripped = raw.replace(/\s+/g, '').replace(/kz|aoa/gi, '').trim();
  if (!stripped) return NaN;
  let normalized = stripped;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(stripped)) {
    normalized = stripped.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(stripped)) {
    normalized = stripped.replace(/,/g, '');
  } else if (/^\d+(,\d+)?$/.test(stripped)) {
    normalized = stripped.replace(',', '.');
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return NaN;
  return Math.round(value);
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  products,
  adminToken,
  onRefreshProducts,
  onAdminLogout,
  onBack,
}) => {
  const [tab, setTab] = useState<'resumo' | 'produtos' | 'encomendas' | 'clientes'>('resumo');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');

  // Product Form Modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategorySlug>('vestidos');
  const [priceInput, setPriceInput] = useState('45000');
  const [originalPriceInput, setOriginalPriceInput] = useState('0');
  const [stockInput, setStockInput] = useState('10');
  const [sizes, setSizes] = useState<string[]>(['S', 'M', 'L']);
  const [colors, setColors] = useState<string[]>(['Preto']);
  const [imageUrl, setImageUrl] = useState<string>(MEDIA.dressBurgundy);
  const [imagePosition, setImagePosition] = useState('object-[50%_18%]');
  const [material, setMaterial] = useState('');
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(true);
  const [isNew, setIsNew] = useState(true);
  const [onSale, setOnSale] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    try {
      if (adminToken) {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.status === 401) {
          onAdminLogout();
          return;
        }
        if (!res.ok) {
          throw new Error('Falha ao carregar dados');
        }
        const data = (await res.json()) as {
          orders?: Order[];
          customers?: UserProfile[];
          subscribers?: NewsletterSubscriber[];
        };
        setOrders(data.orders || []);
        setCustomers(data.customers || []);
        setSubscribers(data.subscribers || []);
      } else {
        const [ords, custs, subs] = await Promise.all([
          fetchAllOrders(),
          fetchAllCustomers(),
          fetchSubscribers(),
        ]);
        setOrders(ords);
        setCustomers(custs);
        setSubscribers(subs);
      }
    } catch {
      setNotice('Não foi possível carregar todos os dados administrativos neste momento.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminData();
  }, [adminToken]);

  const openCreateForm = () => {
    setEditingProduct(null);
    setTitle('');
    setCategory('vestidos');
    setPriceInput('45000');
    setOriginalPriceInput('0');
    setStockInput('10');
    setSizes(['XS', 'S', 'M', 'L']);
    setColors(['Preto', 'Champagne']);
    setImageUrl(MEDIA.dressBurgundy);
    setImagePosition('object-[50%_18%]');
    setMaterial('');
    setDescription('');
    setFeatured(false);
    setIsNew(true);
    setOnSale(false);
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (p: Product) => {
    setEditingProduct(p);
    setTitle(p.title);
    setCategory(p.category);
    setPriceInput(String(p.priceKz));
    setOriginalPriceInput(String(p.originalPriceKz || 0));
    setStockInput(String(p.stock));
    setSizes(p.sizes);
    setColors(p.colors);
    setImageUrl(p.imageUrl);
    setImagePosition(p.imagePosition || 'object-center');
    setMaterial(p.material || '');
    setDescription(p.description);
    setFeatured(p.featured);
    setIsNew(p.isNew);
    setOnSale(p.onSale);
    setFormError('');
    setFormOpen(true);
  };

  const parsedPricePreview = parseKzInput(priceInput);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setNotice('');

    if (!title.trim()) {
      setFormError('Indique o nome da peça.');
      return;
    }

    const parsedPrice = parseKzInput(priceInput);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 100000000) {
      setFormError('Indique um preço válido entre 1 Kz e 100.000.000 Kz (exemplo: 25000).');
      return;
    }

    const parsedOriginal = parseKzInput(originalPriceInput);
    const cleanOriginal =
      Number.isFinite(parsedOriginal) && parsedOriginal > 0
        ? Math.min(100000000, parsedOriginal)
        : 0;

    const rawStock = Number(stockInput);
    if (!Number.isFinite(rawStock) || rawStock < 0) {
      setFormError('Indique um stock válido (0 ou superior).');
      return;
    }
    const cleanStock = Math.min(100000, Math.floor(rawStock));

    const cleanImageUrl = imageUrl.trim();
    if (!cleanImageUrl || !(cleanImageUrl.startsWith('/') || /^https?:\/\//i.test(cleanImageUrl))) {
      setFormError('Indique um URL de fotografia válido (começando por /, http:// ou https://).');
      return;
    }

    setSaving(true);
    try {
      const effectiveOriginal =
        onSale && cleanOriginal > parsedPrice ? cleanOriginal : 0;
      const effectiveDiscount =
        onSale && effectiveOriginal > parsedPrice
          ? Math.round(((effectiveOriginal - parsedPrice) / effectiveOriginal) * 100)
          : 0;

      const payload = {
        title: title.trim(),
        category,
        priceKz: parsedPrice,
        originalPriceKz: effectiveOriginal,
        discountPercent: effectiveDiscount,
        stock: cleanStock,
        sizes: sizes.length > 0 ? sizes : ['M'],
        colors: colors.length > 0 ? colors : ['Preto'],
        imageUrl: imageUrl.trim(),
        imagePosition,
        material: material.trim(),
        description: description.trim() || `${title.trim()} — Coleção exclusiva MUIÉ Angola.`,
        featured,
        isNew,
        onSale,
      };

      let savedPrice = parsedPrice;

      if (adminToken) {
        const url = editingProduct
          ? `/api/admin/products/${encodeURIComponent(editingProduct.id)}`
          : '/api/admin/products';
        const method = editingProduct ? 'PUT' : 'POST';
        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          product?: Product;
        };
        if (res.status === 401) {
          onAdminLogout();
          return;
        }
        if (!res.ok) {
          throw new Error(data.error || 'Erro ao guardar produto.');
        }
        if (data.product && typeof data.product.priceKz === 'number') {
          savedPrice = data.product.priceKz;
        }
      } else {
        await saveFirestoreProduct(payload, editingProduct ? editingProduct.id : undefined);
      }

      await onRefreshProducts();
      setFormOpen(false);
      setNotice(
        editingProduct
          ? `Guardado com sucesso! Novo preço de "${payload.title}": ${formatKz(savedPrice)}.`
          : `Novo produto publicado por ${formatKz(savedPrice)}.`
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Erro ao guardar produto. Confirme os dados e tente novamente.';
      setFormError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      if (adminToken) {
        const res = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!res.ok) throw new Error('Falha ao eliminar');
      } else {
        if (product.isLocalFallback) {
          setNotice('Sincronize primeiro o catálogo inicial com o Firestore.');
          return;
        }
        await deleteFirestoreProduct(product.id);
      }
      setNotice(`"${product.title}" removido do catálogo.`);
      await onRefreshProducts();
    } catch {
      setNotice('Erro ao remover produto.');
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setNotice('');
    try {
      const count = await seedInitialCatalog();
      await onRefreshProducts();
      setNotice(`${count} peças MUIÉ gravadas no Firestore com sucesso.`);
    } catch {
      setNotice('Não foi possível sincronizar o catálogo inicial no Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      if (adminToken) {
        const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status }),
        });
        if (!res.ok) throw new Error('Falha ao atualizar');
      } else {
        await updateFirestoreOrderStatus(orderId, status);
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      setNotice('Estado da encomenda atualizado.');
    } catch {
      setNotice('Erro ao atualizar estado da encomenda.');
    }
  };

  const totalRevenueKz = orders
    .filter((o) => o.status !== 'cancelada')
    .reduce((sum, o) => sum + o.totalKz, 0);
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const hasLocalOnlyProducts = !adminToken && products.some((p) => p.isLocalFallback);

  return (
    <section className="muie-container py-7 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E7DAC4]">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#6B5D4A] hover:text-[#0A0908] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar à Loja</span>
          </button>
          <h1 className="font-display text-[clamp(1.6rem,3.5vw,2.1rem)] font-semibold text-[#0A0908] leading-tight">
            Área Administrativa MUIÉ
          </h1>
          <p className="text-sm text-[#6B5D4A] mt-1">
            Gestão completa de catálogo, stock, preços em Kwanza, clientes e encomendas de Angola.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasLocalOnlyProducts && (
            <button
              type="button"
              onClick={() => void handleSeedCatalog()}
              disabled={seeding}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#0A0908] bg-[#FBF8F3] px-4 py-2 text-xs font-semibold text-[#0A0908] hover:bg-[#0A0908] hover:text-[#EBD09B] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${seeding ? 'animate-spin' : ''}`} />
              <span>{seeding ? 'A sincronizar...' : 'Sincronizar Firestore'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateForm}
            className="muie-add-btn inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-[#0A0908] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Novo Produto</span>
          </button>
          {adminToken && (
            <button
              type="button"
              onClick={onAdminLogout}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2 text-xs font-medium text-[#3E352A] hover:border-[#0A0908] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="mt-5 flex items-center justify-between rounded-xl bg-[#0A0908] px-4 py-3 text-sm text-[#EBD09B]">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="p-1 text-[#E7DAC4]/70 hover:text-white cursor-pointer"
            aria-label="Fechar aviso"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex items-center gap-1 sm:gap-2 border-b border-[#E7DAC4] overflow-x-auto muie-no-scrollbar">
        {(
          [
            { id: 'resumo', label: 'Resumo' },
            { id: 'produtos', label: `Produtos (${products.length})` },
            { id: 'encomendas', label: `Encomendas (${orders.length})` },
            { id: 'clientes', label: `Clientes (${customers.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[44px] px-3.5 sm:px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id
                ? 'border-[#0A0908] text-[#0A0908]'
                : 'border-transparent text-[#6B5D4A] hover:text-[#0A0908]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="mt-6 sm:mt-8">
        {tab === 'resumo' && (
          <div className="space-y-6 sm:space-y-8">
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {[
                { label: 'Receita Confirmada', value: formatKz(totalRevenueKz), icon: ShoppingBag },
                { label: 'Encomendas', value: String(orders.length), icon: Package },
                { label: 'Stock Total', value: `${totalStock} un.`, icon: RefreshCw },
                { label: 'Clientes Registadas', value: String(customers.length), icon: Users },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="muie-glass-card rounded-2xl border border-[#DFCCA8] p-5"
                >
                  <stat.icon className="h-5 w-5 text-[#9C732F] mb-3" />
                  <p className="text-xs font-medium text-[#6B5D4A] uppercase tracking-wider">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#0A0908] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="muie-glass-card rounded-2xl border border-[#DFCCA8] p-6">
              <h2 className="font-display text-xl font-semibold text-[#0A0908] mb-3">
                Subscritoras da Newsletter ({subscribers.length})
              </h2>
              {subscribers.length === 0 ? (
                <p className="text-sm text-[#6B5D4A]">
                  Ainda não existem subscrições registadas na newsletter.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subscribers.map((sub) => (
                    <span
                      key={sub.id}
                      className="rounded-lg bg-[#F3ECDF] px-3 py-1.5 text-xs text-[#3E352A]"
                    >
                      {sub.email}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'produtos' && (
          <>
            {/* Mobile-first compact product cards */}
            <div className="space-y-3 md:hidden">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="muie-glass-card rounded-2xl border border-[#DFCCA8] p-3.5 flex gap-3"
                >
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EAE0CF]">
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.title}
                      className={`h-full w-full object-cover ${product.imagePosition || 'object-center'}`}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <p className="font-semibold text-sm text-[#0A0908] line-clamp-1">
                        {product.title}
                      </p>
                      <p className="text-xs text-[#7A6E5C] capitalize mt-0.5">
                        {product.category} · Stock:{' '}
                        <span className={product.stock <= 5 ? 'font-semibold text-[#6B1D2C]' : ''}>
                          {product.stock}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-sm font-bold text-[#0A0908] tabular-nums">
                        {formatKz(product.priceKz)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(product)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#F3ECDF] px-2.5 text-xs font-medium text-[#0A0908] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Editar / Preço</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(product)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#6B1D2C] hover:bg-[#6B1D2C]/10 cursor-pointer"
                          aria-label={`Eliminar ${product.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tablet & Desktop structured table */}
            <div className="hidden md:block muie-glass-card overflow-x-auto rounded-2xl border border-[#DFCCA8] muie-scrollbar">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#E7DAC4] bg-[#F3ECDF]/85 text-xs uppercase tracking-wider text-[#5C5040]">
                  <tr>
                    <th className="px-4 py-3.5">Peça</th>
                    <th className="px-4 py-3.5">Categoria</th>
                    <th className="px-4 py-3.5 text-right">Preço</th>
                    <th className="px-4 py-3.5 text-right">Stock</th>
                    <th className="px-4 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6D5]">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-[#F7F1E7]/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-[#EAE0CF]">
                            <SafeImage
                              src={product.imageUrl}
                              alt={product.title}
                              className={`h-full w-full object-cover ${product.imagePosition || 'object-center'}`}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0A0908] truncate">{product.title}</p>
                            <p className="text-xs text-[#7A6E5C]">
                              {product.featured ? 'Destaque' : 'Catálogo'}
                              {product.onSale ? ' · Promoção' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#4D4438] capitalize">{product.category}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0A0908] tabular-nums whitespace-nowrap">
                        {formatKz(product.priceKz)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className={product.stock <= 5 ? 'font-semibold text-[#6B1D2C]' : 'text-[#3E352A]'}>
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditForm(product)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0A0908] hover:bg-[#E7DAC4] cursor-pointer mr-1"
                          aria-label={`Editar ${product.title}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Editar / Preço</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(product)}
                          className="inline-flex items-center rounded-lg p-1.5 text-[#6B1D2C] hover:bg-[#6B1D2C]/10 cursor-pointer"
                          aria-label={`Eliminar ${product.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'encomendas' && (
          <div className="space-y-4">
            {loading ? (
              <p className="text-sm text-[#6B5D4A]">A carregar encomendas...</p>
            ) : orders.length === 0 ? (
              <div className="muie-glass-card rounded-2xl border border-[#DFCCA8] p-12 text-center">
                <p className="font-display text-xl text-[#0A0908]">Sem encomendas registadas</p>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="muie-glass-card rounded-2xl border border-[#DFCCA8] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-display text-lg font-semibold text-[#0A0908] tabular-nums">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs text-[#6B5D4A]">{order.customerName}</span>
                      <span className="text-xs text-[#7A6E5C]">{order.customerPhone}</span>
                    </div>
                    <p className="text-sm text-[#4D4438]">
                      {order.province} · {order.municipality} — {order.address}
                    </p>
                    <p className="text-xs text-[#7A6E5C]">
                      {order.items.map((i) => `${i.quantity}× ${i.title} (${i.size})`).join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t border-[#EFE6D5] lg:border-t-0">
                    <span className="text-base font-bold text-[#0A0908] tabular-nums">
                      {formatKz(order.totalKz)}
                    </span>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        void handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      aria-label={`Estado da encomenda ${order.orderNumber}`}
                      className="min-h-[42px] rounded-xl border border-[#D4C3A3] bg-[#F3ECDF] px-3 py-2 text-base sm:text-xs font-semibold text-[#0A0908] focus:outline-none cursor-pointer"
                    >
                      {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'clientes' && (
          <div className="muie-glass-card overflow-x-auto rounded-2xl border border-[#DFCCA8] muie-scrollbar">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[#E7DAC4] bg-[#F3ECDF]/85 text-xs uppercase tracking-wider text-[#5C5040]">
                <tr>
                  <th className="px-4 py-3.5">Cliente</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Telefone</th>
                  <th className="px-4 py-3.5">Província</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE6D5]">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[#6B5D4A]">
                      Sem clientes registadas ainda.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.uid}>
                      <td className="px-4 py-3 font-medium text-[#0A0908]">{c.displayName}</td>
                      <td className="px-4 py-3 text-[#4D4438] break-all">{c.email}</td>
                      <td className="px-4 py-3 text-[#4D4438] tabular-nums whitespace-nowrap">{c.phone || '—'}</td>
                      <td className="px-4 py-3 text-[#4D4438] whitespace-nowrap">{c.province || 'Luanda'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Create/Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#FBF8F3] p-5 sm:p-8 shadow-2xl border border-[#E7DAC4] muie-scrollbar">
            <div className="flex items-center justify-between pb-4 border-b border-[#E7DAC4] mb-5 sm:mb-6">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0A0908]">
                {editingProduct ? 'Editar Produto' : 'Adicionar Novo Produto'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#EFE6D5] cursor-pointer"
                aria-label="Fechar formulário"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#B5312A]/40 bg-[#B5312A]/10 px-4 py-2.5 text-xs font-medium text-[#6B1D2C]"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4D4438]">
                    Nome da Peça
                  </span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-white px-3.5 py-2 text-base sm:text-sm focus:outline-none focus:border-[#0A0908]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4D4438]">
                    Categoria
                  </span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategorySlug)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-white px-3.5 py-2 text-base sm:text-sm focus:outline-none focus:border-[#0A0908]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4D4438]">
                    Preço (Kz)
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={priceInput}
                    onChange={(e) => {
                      setPriceInput(e.target.value);
                      setFormError('');
                    }}
                    placeholder="Ex: 35000"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#C99B4E] bg-white px-3.5 py-2 text-base sm:text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D4AE6A]/40"
                  />
                  <span className="mt-1 block text-[11px] text-[#7A6E5C] tabular-nums">
                    {Number.isFinite(parsedPricePreview) && parsedPricePreview > 0
                      ? `Na loja: ${formatKz(parsedPricePreview)}`
                      : 'Introduza um valor em Kwanzas'}
                  </span>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4D4438]">
                    Preço Original
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={originalPriceInput}
                    onChange={(e) => setOriginalPriceInput(e.target.value)}
                    placeholder="0"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-white px-3.5 py-2 text-base sm:text-sm tabular-nums focus:outline-none focus:border-[#0A0908]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4D4438]">
                    Stock
                  </span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={stockInput}
                    onChange={(e) => setStockInput(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-white px-3.5 py-2 text-base sm:text-sm tabular-nums focus:outline-none focus:border-[#0A0908]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#4D4438]">
                  URL da Fotografia
                </span>
                <input
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-white px-3.5 py-2 text-base sm:text-sm focus:outline-none focus:border-[#0A0908]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setImageUrl(preset.url)}
                      className="rounded-lg border border-[#DFD1B8] bg-[#F3ECDF] px-2.5 py-1 text-[11px] text-[#3E352A] hover:border-[#0A0908] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#4D4438]">
                  Descrição
                </span>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D4C3A3] bg-white px-3.5 py-2 text-base sm:text-sm focus:outline-none focus:border-[#0A0908]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#4D4438] mb-1.5">
                    Tamanhos
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABLE_SIZES.map((s) => {
                      const active = sizes.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            setSizes((prev) =>
                              prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                            active
                              ? 'bg-[#0A0908] text-[#EBD09B] border-[#0A0908]'
                              : 'bg-white border-[#D4C3A3] text-[#3E352A]'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#4D4438] mb-1.5">
                    Cores
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABLE_COLORS.map((c) => {
                      const active = colors.includes(c.name);
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() =>
                            setColors((prev) =>
                              prev.includes(c.name)
                                ? prev.filter((x) => x !== c.name)
                                : [...prev, c.name]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                            active
                              ? 'bg-[#0A0908] text-[#EBD09B] border-[#0A0908]'
                              : 'bg-white border-[#D4C3A3] text-[#3E352A]'
                          }`}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#0A0908]" />
                  <span>Em Destaque</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} className="accent-[#0A0908]" />
                  <span>Novidade</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={onSale} onChange={(e) => setOnSale(e.target.checked)} className="accent-[#0A0908]" />
                  <span>Em Promoção</span>
                </label>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3 pt-4 border-t border-[#E7DAC4]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[44px] rounded-xl border border-[#D4C3A3] px-5 py-2.5 text-sm font-medium text-[#3E352A] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="muie-add-btn min-h-[44px] rounded-xl px-6 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'A guardar...' : 'Guardar Produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
