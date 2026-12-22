import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Flame,
  Grid,
  Headphones,
  Heart,
  Home,
  Lock,
  Menu,
  Phone,
  Search,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AccountView } from './components/AccountView';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AmbienceControls } from './components/AmbienceControls';
import { AnimatedLuxuryWallpaper } from './components/AnimatedLuxuryWallpaper';
import { BrandInfoModal } from './components/BrandInfoModal';
import { BrandLogo } from './components/BrandLogo';
import { CartDrawer } from './components/CartDrawer';
import { CatalogView } from './components/CatalogView';
import { CategoryArt } from './components/CategoryArt';
import { CheckoutView } from './components/CheckoutView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProductCard } from './components/ProductCard';
import { ProductDetailView } from './components/ProductDetailView';
import { StarlightEffectOverlay } from './components/StarlightEffectOverlay';
import { WelcomeSplash } from './components/WelcomeSplash';
import { CATEGORIES, INITIAL_CATALOG, MEDIA } from './data/catalog';
import { ambientAudio } from './lib/ambientAudio';
import { auth, db, googleProvider, testConnection } from './lib/firebase';
import {
  fetchProducts,
  fetchUserFavorites,
  subscribeNewsletter,
  syncUserProfile,
  toggleFavoriteInDb,
} from './lib/storeService';
import {
  ADMIN_EMAIL,
  CartItem,
  CategorySlug,
  Product,
} from './types/store';

type AppRoute = 'home' | 'catalog' | 'product' | 'checkout' | 'account' | 'admin';

const HERO_SLIDES = [
  {
    kicker: 'Bem-vinda à',
    title: 'Muié',
    subtitle: 'Moda que inspira, eleva e valoriza a sua beleza em Angola.',
    cta: 'Comprar agora',
    action: 'all' as const,
    image: MEDIA.heroLuxuryAtelier,
    position: 'object-[78%_20%]',
    isPortrait: false,
  },
  {
    kicker: 'Nova Coleção',
    title: 'Muié',
    subtitle: 'Alfaiataria impecável, presença marcante e sofisticação em cada detalhe.',
    cta: 'Ver novidades',
    action: 'new' as const,
    image: MEDIA.welcomeUserLeft,
    position: 'object-top',
    isPortrait: true,
  },
  {
    kicker: 'Alta-Costura',
    title: 'Elegância',
    subtitle: 'Peças exclusivas criadas para momentos inesquecíveis em toda Angola.',
    cta: 'Ver coleção',
    action: 'all' as const,
    image: MEDIA.welcomeUserRight,
    position: 'object-top',
    isPortrait: true,
  },
  {
    kicker: 'Look do Dia',
    title: 'Atitude',
    subtitle: 'Jaqueta em pele chocolate, alfaiataria larga e autenticidade urbana com assinatura Muié.',
    cta: 'Explorar looks',
    action: 'new' as const,
    image: MEDIA.heroLookBrown,
    position: 'object-top',
    isPortrait: true,
  },
  {
    kicker: 'Tendência',
    title: 'Vibração',
    subtitle: 'Cores vibrantes e cortes fluidos que iluminam cada passeio em Luanda.',
    cta: 'Ver novidades',
    action: 'new' as const,
    image: MEDIA.heroLookOrange,
    position: 'object-top',
    isPortrait: true,
  },
  {
    kicker: 'Estilo Urbano',
    title: 'Poder',
    subtitle: 'Blazer estruturado, mistura de texturas e confiança inconfundível.',
    cta: 'Ver coleção',
    action: 'all' as const,
    image: MEDIA.heroLookBlazer,
    position: 'object-top',
    isPortrait: true,
  },
  {
    kicker: 'Chic Minimal',
    title: 'Marfim',
    subtitle: 'Conjunto risca de giz em tom marfim para uma elegância fresca e intemporal.',
    cta: 'Comprar conjunto',
    action: 'all' as const,
    image: MEDIA.heroLookIvory,
    position: 'object-top',
    isPortrait: true,
  },
  {
    kicker: 'Nova Coleção',
    title: 'Luanda',
    subtitle: 'Alfaiataria impecável, sedas champanhe e veludo noir para noites inesquecíveis.',
    cta: 'Ver novidades',
    action: 'new' as const,
    image: MEDIA.suitChampagne,
    position: 'object-[50%_18%]',
    isPortrait: false,
  },
  {
    kicker: 'Seleção Especial',
    title: 'Promoções',
    subtitle: 'Peças exclusivas com até 25% de desconto e entrega rápida nas 18 províncias.',
    cta: 'Aproveitar ofertas',
    action: 'sale' as const,
    image: MEDIA.dressBurgundy,
    position: 'object-[50%_18%]',
    isPortrait: false,
  },
];

const CART_STORAGE_KEY = 'muie_cart_v1';
const STARS_STORAGE_KEY = 'muie_stars_enabled_v1';

export default function App() {
  // Cinematic Welcome Splash (always shown first on fresh load; can replay anytime)
  const [showWelcome, setShowWelcome] = useState(true);

  // Relaxing ambient music & celestial starlight overlay toggles
  const [musicOn, setMusicOn] = useState(false);
  const [starsOn, setStarsOn] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STARS_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  // Navigation & Route state
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [accountInitialTab, setAccountInitialTab] = useState<'perfil' | 'encomendas' | 'favoritos'>('perfil');
  const [infoModal, setInfoModal] = useState<'sobre' | 'contacto' | null>(null);
  const [categoriesDropdownOpen, setCategoriesDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);

  // Catalog & Filters
  const [products, setProducts] = useState<Product[]>(INITIAL_CATALOG);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');
  const [onlyNew, setOnlyNew] = useState(false);
  const [onlySale, setOnlySale] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [maxPriceKz, setMaxPriceKz] = useState(500000);
  const [sortBy, setSortBy] = useState<'destaques' | 'menor' | 'maior' | 'novos'>('destaques');

  // Auth & RBAC (adminToken kept strictly in React memory)
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const hasAdminAccess = isAdmin || Boolean(adminToken);

  // Cart & Favorites
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is CartItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as CartItem).productId === 'string' &&
          typeof (item as CartItem).priceKz === 'number' &&
          Number.isFinite((item as CartItem).priceKz) &&
          typeof (item as CartItem).quantity === 'number' &&
          (item as CartItem).quantity > 0
      );
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  // Newsletter & Toast Feedback
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      ambientAudio.dispose();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STARS_STORAGE_KEY, String(starsOn));
    } catch {
      // Ignore storage quota errors
    }
  }, [starsOn]);

  const handleToggleMusic = async () => {
    if (musicOn) {
      ambientAudio.stop();
      setMusicOn(false);
      showToast('Música desligada.');
    } else {
      const started = await ambientAudio.start();
      if (started) {
        setMusicOn(true);
        showToast('Violino, guitarra e piano ligados.');
      } else {
        showToast('Não foi possível iniciar o áudio neste dispositivo.');
      }
    }
  };

  const handleToggleStars = () => {
    setStarsOn((prev) => {
      const next = !prev;
      showToast(next ? 'Efeito de estrelinhas ligado.' : 'Efeito de estrelinhas desligado.');
      return next;
    });
  };

  // Persist cart in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Boot backend live catalog fetch (with Firestore fallback if populated)
  const refreshProducts = async () => {
    let nextList: Product[] | null = null;
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = (await res.json()) as { products?: Product[] };
        if (Array.isArray(data.products) && data.products.length > 0) {
          nextList = data.products;
        }
      }
    } catch {
      // Fallback to Firestore/local catalog if API unreachable
    }
    if (!nextList) {
      const dbProducts = await fetchProducts();
      nextList = dbProducts.length > 0 ? dbProducts : INITIAL_CATALOG;
    }
    setProducts(nextList);
    setMaxPriceKz((curr) => {
      const highest = nextList!.reduce((max, p) => (p.priceKz > max ? p.priceKz : max), 150000);
      const ceilMax = Math.ceil(highest / 10000) * 10000;
      return curr >= 150000 ? ceilMax : curr;
    });
    setCart((prevCart) =>
      prevCart.map((item) => {
        const matched = nextList!.find((p) => p.id === item.productId);
        return matched && matched.priceKz !== item.priceKz
          ? { ...item, priceKz: matched.priceKz, title: matched.title, imageUrl: matched.imageUrl }
          : item;
      })
    );
    setSelectedProduct((curr) => {
      if (!curr) return null;
      return nextList!.find((p) => p.id === curr.id) || null;
    });
  };

  useEffect(() => {
    void testConnection();
    void refreshProducts();
  }, []);

  // Auth state observer
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
          try {
            await syncUserProfile({
              uid: currentUser.uid,
              displayName: currentUser.displayName,
              email: currentUser.email,
              photoURL: currentUser.photoURL,
            });
          } catch {
            // Non-blocking profile sync error
          }

          // Check admin rights
          let adminAllowed =
            Boolean(currentUser.emailVerified) && currentUser.email === ADMIN_EMAIL;
          if (!adminAllowed) {
            try {
              const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
              adminAllowed = adminDoc.exists();
            } catch {
              adminAllowed = false;
            }
          }
          setIsAdmin(adminAllowed);

          // Load user favorites
          try {
            const favs = await fetchUserFavorites(currentUser.uid);
            setFavoriteIds(new Set(favs.map((f) => f.productId)));
          } catch {
            setFavoriteIds(new Set());
          }
        } else {
          setIsAdmin(false);
          setFavoriteIds(new Set());
        }
      });
    } catch {
      // Allow storefront to load even if auth is unavailable in restricted contexts
    }
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Close category dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCategoriesDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Rotate hero slides gently
  useEffect(() => {
    if (route !== 'home' || showWelcome) return;
    const id = window.setInterval(() => {
      setHeroIndex((idx) => (idx + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [route, showWelcome]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Bem-vinda à sua conta Muié.');
    } catch {
      showToast('Não foi possível iniciar sessão com Google.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setRoute('home');
    showToast('Sessão terminada com sucesso.');
  };

  const handleAddToCart = (
    product: Product,
    size?: string,
    color?: string,
    quantity = 1
  ) => {
    const chosenSize = size || product.sizes[0] || 'M';
    const chosenColor = color || product.colors[0] || 'Preto';
    setCart((prev) => {
      const idx = prev.findIndex(
        (i) =>
          i.productId === product.id &&
          i.size === chosenSize &&
          i.color === chosenColor
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          title: product.title,
          priceKz: product.priceKz,
          imageUrl: product.imageUrl,
          imagePosition: product.imagePosition,
          category: product.category,
          size: chosenSize,
          color: chosenColor,
          quantity,
        },
      ];
    });
    showToast(`${product.title} adicionado ao saco.`);
  };

  const handleUpdateCartQty = (
    productId: string,
    size: string,
    color: string,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size && item.color === color
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size && item.color === color)
      )
    );
  };

  const handleToggleFavorite = async (product: Product) => {
    const exists = favoriteIds.has(product.id);
    if (!user) {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (exists) next.delete(product.id);
        else next.add(product.id);
        return next;
      });
      showToast(
        exists
          ? 'Removido dos favoritos.'
          : 'Guardado localmente. Inicie sessão para sincronizar.'
      );
      return;
    }
    try {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (exists) next.delete(product.id);
        else next.add(product.id);
        return next;
      });
      await toggleFavoriteInDb(user.uid, product, exists);
      showToast(exists ? 'Removido dos favoritos.' : 'Guardado nos favoritos Muié.');
    } catch {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (exists) next.add(product.id);
        else next.delete(product.id);
        return next;
      });
      showToast('Não foi possível atualizar os favoritos.');
    }
  };

  const openCatalog = (opts?: {
    category?: CategorySlug | 'all';
    isNew?: boolean;
    onSale?: boolean;
    keepSearch?: boolean;
  }) => {
    setSelectedCategory(opts?.category ?? 'all');
    setOnlyNew(Boolean(opts?.isNew));
    setOnlySale(Boolean(opts?.onSale));
    if (!opts?.keepSearch) setSearchQuery('');
    setRoute('catalog');
    setCategoriesDropdownOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProduct = (product: Product) => {
    setSelectedProduct(product);
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openCatalog({ category: 'all', keepSearch: true });
  };

  const handleClearFilters = () => {
    setSelectedCategory('all');
    setOnlyNew(false);
    setOnlySale(false);
    setSelectedSize('');
    setSelectedColor('');
    const highest = products.reduce((max, p) => (p.priceKz > max ? p.priceKz : max), 150000);
    setMaxPriceKz(Math.ceil(highest / 10000) * 10000);
    setSortBy('destaques');
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newsletterEmail.trim();
    if (!cleaned.includes('@')) {
      setNewsletterMsg('Indique um e-mail válido.');
      return;
    }
    try {
      await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned }),
      });
      try {
        await subscribeNewsletter(cleaned);
      } catch {
        // Already saved on server
      }
      setNewsletterEmail('');
      setNewsletterMsg('Obrigada! Está inscrita nas novidades Muié.');
    } catch {
      setNewsletterMsg('Não foi possível registar agora. Tente mais tarde.');
    }
  };

  const featuredProducts = useMemo(() => {
    const feat = products.filter((p) => p.featured);
    return (feat.length >= 4 ? feat : products).slice(0, 4);
  }, [products]);

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return products.filter((p) => p.id !== selectedProduct.id).slice(0, 4);
  }, [products, selectedProduct]);

  const totalCartCount = cart.reduce((acc, item) => acc + (item.quantity || 0), 0);
  const currentHero = HERO_SLIDES[heroIndex % HERO_SLIDES.length] || HERO_SLIDES[0];

  return (
    <ErrorBoundary>
      <div className="relative min-h-[100dvh] flex flex-col bg-[#F8F2E7] text-[#0A0908]">
        {/* Living Animated Champagne-Silk & Gold-Dust Wallpaper behind the entire storefront */}
        <AnimatedLuxuryWallpaper
          theme="ivory"
          intensity={1.55}
          className="fixed inset-0 z-0 h-full w-full"
        />

        {/* Feminine Celestial Starlight Overlay inside the store (toggleable ON/OFF) */}
        <StarlightEffectOverlay enabled={starsOn && !showWelcome} />

        {/* Animated Welcome Entrance */}
        {showWelcome && <WelcomeSplash onEnter={() => setShowWelcome(false)} />}

        {/* HEADER — Exact MUIÉ Obsidian & Champagne Identity */}
        <header className="sticky top-0 z-40 bg-[#0A0908] text-[#FBF8F3] shadow-[0_6px_28px_rgba(0,0,0,0.32)] pt-safe">
          {/* Primary Row */}
          <div className="muie-container flex items-center justify-between gap-2 sm:gap-4 h-16 sm:h-[74px] lg:h-20">
            {/* Brand Logo */}
            <BrandLogo
              variant="light"
              onClick={() => {
                setRoute('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* Search Bar (Tablet & Desktop) */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-xl items-center relative mx-2 lg:mx-4"
            >
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#C9BDA6]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar roupas..."
                className="w-full rounded-full bg-[#1C1915] border border-[#2F2A22] py-2.5 pl-11 pr-4 text-sm text-[#FBF8F3] placeholder:text-[#9C907D] focus:border-[#D4AE6A] focus:outline-none transition-colors"
              />
            </form>

            {/* Right Icons: Account, Favorites, Bag, Mobile Menu */}
            <div className="flex items-center gap-0.5 min-[380px]:gap-1 sm:gap-2 lg:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAccountInitialTab('perfil');
                  setRoute('account');
                }}
                className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#FBF8F3] hover:bg-white/10 hover:text-[#EBD09B] transition-colors cursor-pointer"
                aria-label="A minha conta"
              >
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-[#D4AE6A]"
                  />
                ) : (
                  <UserIcon className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAccountInitialTab('favoritos');
                  setRoute('account');
                }}
                className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#FBF8F3] hover:bg-white/10 hover:text-[#EBD09B] transition-colors cursor-pointer"
                aria-label="Favoritos"
              >
                <Heart className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
                {favoriteIds.size > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#D4AE6A]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#FBF8F3] hover:bg-white/10 hover:text-[#EBD09B] transition-colors cursor-pointer"
                aria-label="Abrir carrinho"
              >
                <ShoppingCart className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
                <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-[18px] sm:h-5 sm:min-w-[20px] items-center justify-center rounded-full bg-[#B5312A] px-1 text-[10px] font-bold text-white tabular-nums">
                  {totalCartCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="flex md:hidden h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#FBF8F3] hover:bg-white/10 cursor-pointer"
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Sub-Navigation Bar (Tablet & Desktop) */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:block border-t border-white/10 bg-[#12100D]"
          >
            <div className="muie-container flex items-center justify-center gap-1 lg:gap-4 h-12 text-[13px] lg:text-[13.5px] overflow-x-auto muie-no-scrollbar">
              <button
                type="button"
                onClick={() => setRoute('home')}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'home'
                    ? 'bg-gradient-to-b from-[#6B4E23]/80 to-[#3D2C13]/90 text-[#F5DFB0] shadow-[inset_0_1px_0_rgba(235,208,155,0.3)]'
                    : 'text-[#E7DAC4] hover:text-[#EBD09B]'
                }`}
              >
                <Home className="h-4 w-4 text-[#D4AE6A]" />
                <span>Início</span>
              </button>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setCategoriesDropdownOpen((v) => !v)}
                  className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    route === 'catalog' && !onlyNew && !onlySale
                      ? 'text-[#EBD09B]'
                      : 'text-[#E7DAC4] hover:text-[#EBD09B]'
                  }`}
                >
                  <Grid className="h-4 w-4 text-[#D4AE6A]" />
                  <span>Categorias</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {categoriesDropdownOpen && (
                  <div className="absolute left-0 top-full mt-2 w-60 rounded-2xl border border-[#2F2A22] bg-[#14120E] py-2 shadow-2xl z-50">
                    <button
                      type="button"
                      onClick={() => openCatalog({ category: 'all' })}
                      className="w-full px-4 py-2 text-left text-sm font-semibold text-[#EBD09B] hover:bg-white/5 cursor-pointer"
                    >
                      Toda a Coleção
                    </button>
                    <div className="my-1 border-t border-white/10" />
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => openCatalog({ category: cat.slug })}
                        className="w-full px-4 py-2 text-left text-sm text-[#E7DAC4] hover:bg-white/5 hover:text-[#EBD09B] cursor-pointer"
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openCatalog({ isNew: true })}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'catalog' && onlyNew ? 'text-[#EBD09B]' : 'text-[#E7DAC4] hover:text-[#EBD09B]'
                }`}
              >
                <Star className="h-4 w-4 text-[#D4AE6A]" />
                <span>Novidades</span>
              </button>

              <button
                type="button"
                onClick={() => openCatalog({ onSale: true })}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'catalog' && onlySale ? 'text-[#EBD09B]' : 'text-[#E7DAC4] hover:text-[#EBD09B]'
                }`}
              >
                <Flame className="h-4 w-4 text-[#D4AE6A]" />
                <span>Promoções</span>
              </button>

              <button
                type="button"
                onClick={() => setInfoModal('sobre')}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg font-medium text-[#E7DAC4] hover:text-[#EBD09B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Tag className="h-4 w-4 text-[#D4AE6A]" />
                <span>Sobre Nós</span>
              </button>

              <button
                type="button"
                onClick={() => setInfoModal('contacto')}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg font-medium text-[#E7DAC4] hover:text-[#EBD09B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Phone className="h-4 w-4 text-[#D4AE6A]" />
                <span>Contacto</span>
              </button>
            </div>
          </nav>

          {/* Mobile Search + Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-white/10 bg-[#12100D] px-4 py-4 space-y-4 max-h-[calc(100dvh-4rem)] overflow-y-auto muie-scrollbar">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C9BDA6]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar roupas..."
                  className="min-h-[44px] w-full rounded-full bg-[#1F1B16] border border-[#2F2A22] py-2.5 pl-10 pr-4 text-base text-[#FBF8F3] placeholder:text-[#9C907D] focus:border-[#D4AE6A] focus:outline-none"
                />
              </form>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setRoute('home');
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-white/5 px-3.5 py-2.5 text-left font-medium text-[#EBD09B] cursor-pointer"
                >
                  Início
                </button>
                <button
                  type="button"
                  onClick={() => openCatalog({ category: 'all' })}
                  className="min-h-[44px] rounded-xl bg-white/5 px-3.5 py-2.5 text-left text-[#E7DAC4] cursor-pointer"
                >
                  Categorias
                </button>
                <button
                  type="button"
                  onClick={() => openCatalog({ isNew: true })}
                  className="min-h-[44px] rounded-xl bg-white/5 px-3.5 py-2.5 text-left text-[#E7DAC4] cursor-pointer"
                >
                  Novidades
                </button>
                <button
                  type="button"
                  onClick={() => openCatalog({ onSale: true })}
                  className="min-h-[44px] rounded-xl bg-white/5 px-3.5 py-2.5 text-left text-[#E7DAC4] cursor-pointer"
                >
                  Promoções
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInfoModal('sobre');
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-white/5 px-3.5 py-2.5 text-left text-[#E7DAC4] cursor-pointer"
                >
                  Sobre Nós
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInfoModal('contacto');
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-white/5 px-3.5 py-2.5 text-left text-[#E7DAC4] cursor-pointer"
                >
                  Contacto
                </button>
              </div>
            </div>
          )}
        </header>

        {/* MAIN CONTENT */}
        <main className="relative z-10 flex-1">
          {route === 'home' && (
            <>
              {/* HERO BANNER — Exact original full-bleed campaign layout with all slides including the two real photos */}
              <section className="relative overflow-hidden bg-[#EFE6D6]/70 border-b border-[#E7DAC4]/70">
                <div className="muie-hero-frame relative mx-auto max-w-[1600px] min-h-[380px] sm:min-h-[460px] lg:min-h-[540px] 2xl:min-h-[600px] flex items-center">
                  {/* Full-bleed campaign background */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={heroIndex}
                      initial={{ opacity: 0.35, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.35 }}
                      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 overflow-hidden"
                    >
                      {currentHero.isPortrait ? (
                        <>
                          {/* Ambient blurred full-bleed extension so wide screens stay seamless */}
                          <img
                            src={currentHero.image}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center scale-110 blur-2xl opacity-55"
                          />
                          {/* Crisp full-height uncropped portrait aligned on the right */}
                          <div className="absolute inset-y-0 right-0 sm:right-6 lg:right-14 flex max-w-full items-end justify-end h-full">
                            <img
                              src={currentHero.image}
                              alt={currentHero.title}
                              loading="eager"
                              decoding="async"
                              fetchPriority={heroIndex === 0 ? 'high' : 'auto'}
                              referrerPolicy="no-referrer"
                              className="h-full w-auto max-w-full object-contain object-bottom muie-hero-animate shadow-[0_0_48px_rgba(10,9,8,0.18)]"
                            />
                          </div>
                        </>
                      ) : (
                        <img
                          src={currentHero.image}
                          alt={currentHero.title}
                          loading="eager"
                          decoding="async"
                          fetchPriority={heroIndex === 0 ? 'high' : 'auto'}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover muie-hero-animate ${currentHero.position}`}
                        />
                      )}
                      {/* Mobile-first scrim for crisp serif contrast at every width */}
                      <div className="muie-hero-scrim absolute inset-0" />
                    </motion.div>
                  </AnimatePresence>

                  {/* Left Campaign Typography */}
                  <div className="relative z-10 w-full max-w-xl px-5 sm:px-10 lg:px-14 py-9 sm:py-12">
                    <p className="font-display muie-hero-kicker text-[#1A1612] tracking-tight">
                      {currentHero.kicker}
                    </p>
                    <h1 className="font-display muie-hero-title font-semibold tracking-tight text-[#0A0908] mt-1">
                      {currentHero.title}
                    </h1>
                    {/* Signature champagne gold curved swoosh matching reference */}
                    <svg
                      viewBox="0 0 280 20"
                      className="w-40 min-[380px]:w-52 sm:w-72 mt-1 -ml-1"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 14C68 3 172 3 276 11C182 8 82 9 4 14Z"
                        fill="#D4AE6A"
                      />
                    </svg>
                    <p className="mt-3 sm:mt-4 max-w-md muie-hero-subtitle leading-relaxed text-[#2C241B] font-medium">
                      {currentHero.subtitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (currentHero.action === 'new') openCatalog({ isNew: true });
                        else if (currentHero.action === 'sale') openCatalog({ onSale: true });
                        else openCatalog({ category: 'all' });
                      }}
                      className="muie-shimmer-btn muie-gold-gradient muie-gold-gradient-hover mt-5 sm:mt-7 inline-flex min-h-[46px] items-center gap-2.5 sm:gap-3 rounded-full px-6 sm:px-8 py-3 sm:py-3.5 text-sm font-semibold text-[#0A0908] shadow-[0_10px_28px_rgba(201,155,78,0.42)] transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span>{currentHero.cta}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </button>

                    {/* Carousel Indicators */}
                    <div className="mt-7 sm:mt-10 flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {HERO_SLIDES.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setHeroIndex(idx)}
                          aria-label={`Ver destaque ${idx + 1}`}
                          className="flex h-7 items-center justify-center px-0.5 cursor-pointer"
                        >
                          <span
                            className={`block h-2.5 rounded-full transition-all ${
                              idx === heroIndex
                                ? 'w-7 bg-[#C99B4E]'
                                : 'w-2.5 bg-[#0A0908]/25 hover:bg-[#0A0908]/45'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* 9-CATEGORY STRIP — Snap carousel on narrow phones, full ivory grid on tablets/desktops */}
              <section className="muie-container pt-6 sm:pt-8 pb-3 sm:pb-4">
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 -mx-4 px-4 muie-no-scrollbar sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-5 lg:grid-cols-9 sm:gap-3">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => openCatalog({ category: cat.slug })}
                      className="group muie-glass-card shrink-0 w-[92px] min-[390px]:w-[96px] snap-start sm:w-auto flex flex-col items-center rounded-2xl border border-[#DFCCA8]/85 p-2 sm:p-2.5 shadow-[0_6px_18px_rgba(10,9,8,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AE6A] hover:shadow-[0_14px_28px_rgba(184,139,62,0.22)] cursor-pointer"
                    >
                      <div className="flex h-14 sm:h-16 w-full items-center justify-center rounded-xl bg-[#F4ECE0]/70 transition-colors group-hover:bg-[#EBDDBB]/65">
                        <CategoryArt
                          slug={cat.slug}
                          className="h-11 w-11 sm:h-12 sm:w-12 transition-transform duration-300 group-hover:scale-110"
                        />
                      </div>
                      <span className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs font-medium text-[#1E1A15] whitespace-nowrap">
                        {cat.label}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* PRODUTOS EM DESTAQUE — Balanced 1 / 2 / 4 column luxury grid */}
              <section className="muie-container py-7 sm:py-10">
                <div className="flex items-end justify-between gap-3 mb-5 sm:mb-6">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span className="h-6 sm:h-7 w-1 shrink-0 rounded-full muie-gold-gradient" aria-hidden="true" />
                    <h2 className="font-display text-[clamp(1.35rem,3vw,1.95rem)] font-semibold text-[#0A0908] leading-tight">
                      Produtos em Destaque
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCatalog({ category: 'all' })}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 sm:gap-1.5 text-xs sm:text-sm font-semibold text-[#0A0908] hover:text-[#9C732F] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Ver todos</span>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
                  {featuredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isFavorite={favoriteIds.has(product.id)}
                      onToggleFavorite={handleToggleFavorite}
                      onQuickAdd={(p) => handleAddToCart(p)}
                      onOpenProduct={openProduct}
                    />
                  ))}
                </div>
              </section>

              {/* THREE SIGNATURE TRUST CARDS — Alternating Obsidian / Cream / Obsidian */}
              <section className="muie-container pb-10 sm:pb-14 pt-1 sm:pt-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
                  <button
                    type="button"
                    onClick={() => setInfoModal('sobre')}
                    className="group flex items-center justify-between gap-3 rounded-2xl bg-[#0A0908] px-4 sm:px-6 py-4 sm:py-5 text-left text-[#FBF8F3] shadow-[0_10px_28px_rgba(10,9,8,0.16)] transition-transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      <Truck className="h-8 w-8 sm:h-9 sm:w-9 text-[#D4AE6A] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-display text-base sm:text-lg font-semibold leading-tight">
                          Entrega Rápida
                        </p>
                        <p className="text-xs text-[#E7DAC4]/80 mt-0.5">
                          Em todo o país · Luanda 24h
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-[#D4AE6A] transition-transform group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openCatalog({ category: 'all' })}
                    className="group muie-glass-card flex items-center justify-between gap-3 rounded-2xl border border-[#D9C08F]/85 px-4 sm:px-6 py-4 sm:py-5 text-left text-[#0A0908] shadow-[0_10px_26px_rgba(184,139,62,0.14)] transition-all hover:-translate-y-1 hover:border-[#D4AE6A] cursor-pointer"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      <ShieldCheck className="h-8 w-8 sm:h-9 sm:w-9 text-[#0A0908] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-display text-base sm:text-lg font-semibold leading-tight">
                          Compra Segura
                        </p>
                        <p className="text-xs text-[#4D4438] mt-0.5">
                          Multicaixa Express &amp; Referência
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-[#0A0908] transition-transform group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setInfoModal('contacto')}
                    className="group flex items-center justify-between gap-3 rounded-2xl bg-[#0A0908] px-4 sm:px-6 py-4 sm:py-5 text-left text-[#FBF8F3] shadow-[0_10px_28px_rgba(10,9,8,0.16)] transition-transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      <Headphones className="h-8 w-8 sm:h-9 sm:w-9 text-[#D4AE6A] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-display text-base sm:text-lg font-semibold leading-tight">
                          Suporte 24/7
                        </p>
                        <p className="text-xs text-[#E7DAC4]/80 mt-0.5">
                          Estamos sempre aqui
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-[#D4AE6A] transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </section>
            </>
          )}

          {route === 'catalog' && (
            <CatalogView
              products={products}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onlyNew={onlyNew}
              onToggleNew={() => setOnlyNew((v) => !v)}
              onlySale={onlySale}
              onToggleSale={() => setOnlySale((v) => !v)}
              selectedSize={selectedSize}
              onSelectSize={setSelectedSize}
              selectedColor={selectedColor}
              onSelectColor={setSelectedColor}
              maxPriceKz={maxPriceKz}
              onMaxPriceChange={setMaxPriceKz}
              sortBy={sortBy}
              onSortChange={setSortBy}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onQuickAdd={(p) => handleAddToCart(p)}
              onOpenProduct={openProduct}
              onClearFilters={handleClearFilters}
            />
          )}

          {route === 'product' && (
            selectedProduct ? (
              <ProductDetailView
                product={selectedProduct}
                relatedProducts={relatedProducts}
                isFavorite={favoriteIds.has(selectedProduct.id)}
                onBack={() => setRoute('catalog')}
                onAddToCart={handleAddToCart}
                onToggleFavorite={handleToggleFavorite}
                onOpenProduct={openProduct}
                onQuickAdd={(p) => handleAddToCart(p)}
                favoriteIds={favoriteIds}
              />
            ) : (
              <section className="muie-container py-16 text-center">
                <p className="font-display text-2xl font-semibold text-[#0A0908]">
                  Peça não disponível
                </p>
                <p className="mt-2 text-sm text-[#5C5040]">
                  Esta peça foi removida ou já não está no catálogo.
                </p>
                <button
                  type="button"
                  onClick={() => openCatalog({ category: 'all' })}
                  className="muie-gold-gradient mt-6 min-h-[44px] rounded-full px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
                >
                  Explorar Catálogo
                </button>
              </section>
            )
          )}

          {route === 'checkout' && (
            <CheckoutView
              items={cart}
              user={user}
              onSignIn={handleSignIn}
              onBack={() => setRoute('home')}
              onOrderSuccess={() => {
                setCart([]);
                void refreshProducts();
              }}
            />
          )}

          {route === 'account' && (
            <AccountView
              user={user}
              isAdmin={hasAdminAccess}
              products={products}
              favoriteIds={favoriteIds}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onOpenAdmin={() => setRoute('admin')}
              onToggleFavorite={handleToggleFavorite}
              onQuickAdd={(p) => handleAddToCart(p)}
              onOpenProduct={openProduct}
              initialTab={accountInitialTab}
            />
          )}

          {route === 'admin' && (
            hasAdminAccess ? (
              <AdminDashboard
                products={products}
                adminToken={adminToken}
                onRefreshProducts={refreshProducts}
                onAdminLogout={() => {
                  void fetch('/api/admin/logout', { method: 'POST' });
                  setAdminToken(null);
                  setRoute('home');
                  showToast('Sessão administrativa terminada.');
                }}
                onBack={() => setRoute('home')}
              />
            ) : (
              <section className="mx-auto max-w-lg px-4 py-20 text-center">
                <Shield className="mx-auto h-10 w-10 text-[#9C732F] mb-4" />
                <h1 className="font-display text-3xl font-semibold text-[#0A0908]">
                  Acesso Restrito
                </h1>
                <p className="mt-2 text-sm text-[#5C5040]">
                  A área administrativa é exclusiva da proprietária da MUIÉ.
                </p>
                <button
                  type="button"
                  onClick={() => setAdminLoginOpen(true)}
                  className="muie-add-btn mt-6 rounded-full px-7 py-2.5 text-sm font-semibold text-[#0A0908] cursor-pointer"
                >
                  Iniciar Sessão Admin
                </button>
              </section>
            )
          )}
        </main>

        {/* LUXURY BLACK FOOTER */}
        <footer className="relative z-10 bg-[#0A0908] text-[#FBF8F3] pt-10 sm:pt-12 pb-[max(5.25rem,calc(env(safe-area-inset-bottom)+4.5rem))] border-t border-[#D4AE6A]/20">
          <div className="muie-container">
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-[1.2fr_0.85fr_0.95fr_0.75fr_1.25fr] gap-7 sm:gap-8 pb-8 sm:pb-10 border-b border-white/10">
              <div>
                <BrandLogo variant="light" />
                <p className="mt-3 text-xs leading-relaxed text-[#C9BDA6]/80 max-w-xs">
                  Moda feminina de luxo para Angola. Entregas rápidas em Luanda e nas 18 províncias.
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#EBD09B] mb-3">Links Rápidos</h3>
                <ul className="space-y-2 text-xs text-[#E7DAC4]/80">
                  <li>
                    <button type="button" onClick={() => setRoute('home')} className="hover:text-[#EBD09B] cursor-pointer">
                      Início
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => openCatalog({ category: 'all' })} className="hover:text-[#EBD09B] cursor-pointer">
                      Categorias
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoModal('sobre')} className="hover:text-[#EBD09B] cursor-pointer">
                      Sobre Nós
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoModal('contacto')} className="hover:text-[#EBD09B] cursor-pointer">
                      Contacto
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setShowWelcome(true)}
                      className="hover:text-[#EBD09B] cursor-pointer"
                    >
                      Rever boas-vindas
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#EBD09B] mb-3">Ajuda</h3>
                <ul className="space-y-2 text-xs text-[#E7DAC4]/80">
                  <li>
                    <button type="button" onClick={() => setInfoModal('contacto')} className="hover:text-[#EBD09B] cursor-pointer">
                      Perguntas Frequentes
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoModal('sobre')} className="hover:text-[#EBD09B] cursor-pointer">
                      Trocas e Devoluções
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoModal('sobre')} className="hover:text-[#EBD09B] cursor-pointer">
                      Métodos de Pagamento
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setInfoModal('sobre')} className="hover:text-[#EBD09B] cursor-pointer">
                      Política de Privacidade
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#EBD09B] mb-3">Siga-nos</h3>
                <p className="text-xs text-[#E7DAC4]/75">@muie.angola</p>
                <p className="text-xs text-[#C9BDA6]/65 mt-2">Talatona · Luanda</p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#EBD09B] mb-1.5">
                  Receba novidades
                </h3>
                <p className="text-xs text-[#E7DAC4]/75 mb-3">
                  O melhor da moda, em primeira mão.
                </p>
                <form onSubmit={handleNewsletterSubmit} className="flex overflow-hidden rounded-lg bg-[#FBF8F3]">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Seu e-mail"
                    className="min-h-[44px] flex-1 bg-transparent px-3.5 py-2.5 text-base sm:text-xs text-[#0A0908] placeholder:text-[#7A6E5C] focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    aria-label="Subscrever novidades"
                    className="muie-gold-gradient min-w-[44px] px-3.5 text-[#0A0908] hover:opacity-90 cursor-pointer flex items-center justify-center shrink-0"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
                {newsletterMsg && (
                  <p className="mt-2 text-[11px] text-[#EBD09B]">{newsletterMsg}</p>
                )}
              </div>
            </div>

            <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-[#C9BDA6]/75">
              <p>© 2026 Muié. Todos os direitos reservados.</p>
              <div className="inline-flex items-center gap-3">
                <p className="font-editorial italic text-base text-[#D4AE6A] inline-flex items-center gap-1.5">
                  Sempre consigo
                  <Heart className="h-3.5 w-3.5" />
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (hasAdminAccess) setRoute('admin');
                    else setAdminLoginOpen(true);
                  }}
                  aria-label="Acesso restrito"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#C9BDA6]/35 hover:text-[#D4AE6A] hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </footer>

        {/* Shopping Bag Drawer */}
        <CartDrawer
          open={cartOpen}
          items={cart}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onCheckout={() => {
            setCartOpen(false);
            setRoute('checkout');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {/* Brand Info Modal */}
        <BrandInfoModal mode={infoModal} onClose={() => setInfoModal(null)} />

        {/* Protected Admin Login Modal (Phone + Password or Google) */}
        <AdminLoginModal
          open={adminLoginOpen}
          onClose={() => setAdminLoginOpen(false)}
          onAuthenticated={(token) => {
            setAdminToken(token);
            setRoute('admin');
            showToast('Bem-vinda ao Painel Administrativo MUIÉ.');
          }}
          onGoogleSignIn={handleSignIn}
        />

        {/* Floating Music & Starlight Effect Controls */}
        {!showWelcome && (
          <AmbienceControls
            musicOn={musicOn}
            starsOn={starsOn}
            onToggleMusic={() => {
              void handleToggleMusic();
            }}
            onToggleStars={handleToggleStars}
          />
        )}

        {/* Subtle feedback toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="fixed bottom-[max(4.75rem,calc(env(safe-area-inset-bottom)+4.25rem))] sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] rounded-full bg-[#0A0908] border border-[#D4AE6A]/40 px-5 py-2.5 text-center text-xs font-medium text-[#EBD09B] shadow-2xl"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}
