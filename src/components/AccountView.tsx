import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Heart,
  LogOut,
  Package,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { fetchUserOrders, updateUserProfileDetails } from '../lib/storeService';
import {
  ANGOLA_PROVINCES,
  formatKz,
  Order,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  Product,
  UserProfile,
} from '../types/store';
import { ProductCard } from './ProductCard';

interface AccountViewProps {
  user: User | null;
  isAdmin: boolean;
  products: Product[];
  favoriteIds: Set<string>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenAdmin: () => void;
  onToggleFavorite: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  initialTab?: 'perfil' | 'encomendas' | 'favoritos';
}

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  isAdmin,
  products,
  favoriteIds,
  onSignIn,
  onSignOut,
  onOpenAdmin,
  onToggleFavorite,
  onQuickAdd,
  onOpenProduct,
  initialTab = 'perfil',
}) => {
  const [tab, setTab] = useState<'perfil' | 'encomendas' | 'favoritos'>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('Luanda');
  const [address, setAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadData = async () => {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists() && active) {
          const data = snap.data() as UserProfile;
          setDisplayName(data.displayName || user.displayName || '');
          setPhone(data.phone || '');
          setProvince(data.province || 'Luanda');
          setAddress(data.address || '');
        }
      } catch {
        // Ignore silent read error on initial profile load
      }

      if (active) setLoadingOrders(true);
      try {
        const userOrders = await fetchUserOrders(user.uid);
        if (active) setOrders(userOrders);
      } catch {
        if (active) setOrders([]);
      } finally {
        if (active) setLoadingOrders(false);
      }
    };

    void loadData();
    return () => {
      active = false;
    };
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMessage('');
    try {
      await updateUserProfileDetails(
        user.uid,
        {
          displayName,
          phone,
          province,
          address,
        },
        user.email || undefined
      );
      setProfileMessage('Perfil atualizado com sucesso.');
    } catch {
      setProfileMessage('Erro ao guardar alterações. Tente novamente.');
    } finally {
      setSavingProfile(false);
    }
  };

  const favoriteProducts = products.filter((p) => favoriteIds.has(p.id));

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-12 sm:py-16 text-center">
        <div className="rounded-2xl sm:rounded-3xl bg-[#0A0908] text-[#FBF8F3] p-6 sm:p-10 shadow-2xl border border-[#D4AE6A]/25">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AE6A]/45 bg-[#171512] text-[#EBD09B]">
            <UserIcon className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-semibold">A Minha Conta Muié</h1>
          <p className="mt-3 text-sm text-[#E7DAC4]/80 leading-relaxed">
            Inicie sessão com a sua conta Google para guardar favoritos, gerir moradas em Angola e acompanhar as suas encomendas.
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="muie-gold-gradient muie-gold-gradient-hover mt-7 inline-flex items-center justify-center gap-3 rounded-full px-8 py-3 text-sm font-semibold text-[#0A0908] cursor-pointer"
          >
            <span>Entrar com Google</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="muie-container py-7 sm:py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E7DAC4]">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Cliente Muié'}
              referrerPolicy="no-referrer"
              className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 rounded-full object-cover ring-2 ring-[#D4AE6A]"
            />
          ) : (
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-full bg-[#0A0908] text-[#EBD09B] font-display text-lg sm:text-xl font-semibold">
              {(user.displayName || user.email || 'M').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-3xl font-semibold text-[#0A0908] truncate">
              {user.displayName || 'Cliente Muié'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5D4A] break-all">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="muie-gold-gradient inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-[#0A0908] cursor-pointer whitespace-nowrap"
            >
              <Shield className="h-4 w-4" />
              <span>Painel Administrativo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-2 rounded-full border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2 text-xs font-medium text-[#3E352A] hover:border-[#0A0908] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Terminar Sessão</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-1 sm:gap-2 border-b border-[#E7DAC4] overflow-x-auto muie-no-scrollbar">
        <button
          type="button"
          onClick={() => setTab('perfil')}
          className={`inline-flex min-h-[44px] items-center gap-2 px-3.5 sm:px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tab === 'perfil'
              ? 'border-[#0A0908] text-[#0A0908]'
              : 'border-transparent text-[#6B5D4A] hover:text-[#0A0908]'
          }`}
        >
          <UserIcon className="h-4 w-4 shrink-0" />
          <span>Perfil</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('encomendas')}
          className={`inline-flex min-h-[44px] items-center gap-2 px-3.5 sm:px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tab === 'encomendas'
              ? 'border-[#0A0908] text-[#0A0908]'
              : 'border-transparent text-[#6B5D4A] hover:text-[#0A0908]'
          }`}
        >
          <Package className="h-4 w-4 shrink-0" />
          <span>Encomendas ({orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('favoritos')}
          className={`inline-flex min-h-[44px] items-center gap-2 px-3.5 sm:px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tab === 'favoritos'
              ? 'border-[#0A0908] text-[#0A0908]'
              : 'border-transparent text-[#6B5D4A] hover:text-[#0A0908]'
          }`}
        >
          <Heart className="h-4 w-4 shrink-0" />
          <span>Favoritos ({favoriteProducts.length})</span>
        </button>
      </div>

      {/* Content */}
      <div className="mt-8">
        {tab === 'perfil' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-xl space-y-5 rounded-2xl bg-[#F3ECDF]/75 border border-[#E7DAC4] p-6 sm:p-8"
          >
            <h2 className="font-display text-xl font-semibold text-[#0A0908]">
              Dados Pessoais e Entrega
            </h2>
            <label className="block">
              <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
                Nome Completo
              </span>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm focus:border-[#B0873E] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
                Telefone / WhatsApp
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+244 923 000 000"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm focus:border-[#B0873E] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#4D4438] uppercase tracking-wider">
                Província
              </span>
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm focus:border-[#B0873E] focus:outline-none"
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
                Morada Habitual
              </span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Bairro, rua e referência em Angola"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4C3A3] bg-[#FBF8F3] px-4 py-2.5 text-base sm:text-sm focus:border-[#B0873E] focus:outline-none"
              />
            </label>
            {profileMessage && (
              <p className="text-sm font-medium text-[#0A0908]">{profileMessage}</p>
            )}
            <button
              type="submit"
              disabled={savingProfile}
              className="muie-gold-gradient min-h-[44px] w-full sm:w-auto rounded-xl px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? 'A guardar...' : 'Guardar Alterações'}
            </button>
          </form>
        )}

        {tab === 'encomendas' && (
          <div className="space-y-4">
            {loadingOrders ? (
              <p className="text-sm text-[#6B5D4A]">A carregar o seu histórico...</p>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-[#E7DAC4] bg-[#F3ECDF]/60 p-12 text-center">
                <Package className="mx-auto h-8 w-8 text-[#9C732F] mb-3" />
                <p className="font-display text-xl text-[#0A0908]">Ainda não tem encomendas</p>
                <p className="text-sm text-[#6B5D4A] mt-1">
                  As suas compras na Muié aparecerão aqui com o respetivo estado de envio.
                </p>
              </div>
            ) : (
              orders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-2xl border border-[#E7DAC4] bg-[#FBF8F3] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D5] pb-3">
                    <div>
                      <p className="text-xs text-[#7A6E5C] uppercase tracking-wider">Encomenda</p>
                      <p className="font-display text-lg font-semibold text-[#0A0908] tabular-nums">
                        {order.orderNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#9C732F]">
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                      </span>
                      <p className="text-base font-bold text-[#0A0908] tabular-nums">
                        {formatKz(order.totalKz)}
                      </p>
                    </div>
                  </div>
                  <div className="text-sm text-[#4D4438] space-y-1 min-w-0">
                    <p className="break-words">
                      {order.province} · {order.municipality} — {order.address}
                    </p>
                    <p className="text-xs text-[#7A6E5C]">
                      Pagamento: {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {order.items.map((item, idx) => (
                      <span
                        key={`${order.id}-${idx}`}
                        className="text-xs text-[#3E352A] bg-[#F3ECDF] px-3 py-1.5 rounded-lg"
                      >
                        {item.quantity}× {item.title} ({item.size})
                      </span>
                    ))}
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {tab === 'favoritos' && (
          <div>
            {favoriteProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E7DAC4] bg-[#F3ECDF]/60 p-12 text-center">
                <Heart className="mx-auto h-8 w-8 text-[#9C732F] mb-3" />
                <p className="font-display text-xl text-[#0A0908]">A sua lista de favoritos está vazia</p>
                <p className="text-sm text-[#6B5D4A] mt-1">
                  Toque no coração em qualquer peça para a guardar aqui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
                {favoriteProducts.map((product) => (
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
        )}
      </div>
    </section>
  );
};
