export type CategorySlug =
  | 'vestidos'
  | 'blusas'
  | 'calcas'
  | 'saias'
  | 'casacos'
  | 'conjuntos'
  | 'lingerie'
  | 'acessorios'
  | 'calcado';

export type PaymentMethod =
  | 'multicaixa_express'
  | 'referencia'
  | 'transferencia'
  | 'entrega';

export type OrderStatus =
  | 'pendente'
  | 'confirmada'
  | 'em_preparacao'
  | 'enviada'
  | 'entregue'
  | 'cancelada';

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  description: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  category: CategorySlug;
  description: string;
  priceKz: number;
  originalPriceKz?: number;
  discountPercent?: number;
  stock: number;
  sizes: string[];
  colors: string[];
  imageUrl: string;
  imagePosition?: string;
  featured: boolean;
  isNew: boolean;
  onSale: boolean;
  material?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isLocalFallback?: boolean;
}

export interface CartItem {
  productId: string;
  title: string;
  priceKz: number;
  imageUrl: string;
  imagePosition?: string;
  category: CategorySlug;
  size: string;
  color: string;
  quantity: number;
}

export interface FavoriteItem {
  productId: string;
  title: string;
  priceKz: number;
  imageUrl: string;
  category: CategorySlug;
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  province?: string;
  address?: string;
  photoURL?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItemSnapshot {
  productId: string;
  title: string;
  priceKz: number;
  quantity: number;
  size: string;
  color: string;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  province: string;
  municipality: string;
  address: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  status: OrderStatus;
  subtotalKz: number;
  shippingKz: number;
  totalKz: number;
  items: OrderItemSnapshot[];
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt?: unknown;
}

export const ANGOLA_PROVINCES = [
  'Luanda',
  'Benguela',
  'Huíla',
  'Huambo',
  'Cabinda',
  'Namibe',
  'Malanje',
  'Cuanza Sul',
  'Cuanza Norte',
  'Uíge',
  'Zaire',
  'Bengo',
  'Bié',
  'Moxico',
  'Lunda Norte',
  'Lunda Sul',
  'Cunene',
  'Cuando Cubango',
] as const;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendente: 'Pendente',
  confirmada: 'Confirmada',
  em_preparacao: 'Em Preparação',
  enviada: 'Enviada',
  entregue: 'Entregue',
  cancelada: 'Cancelada',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  multicaixa_express: 'Multicaixa Express',
  referencia: 'Pagamento por Referência',
  transferencia: 'Transferência Bancária (IBAN)',
  entrega: 'Pagamento na Entrega (Luanda)',
};

export const ADMIN_EMAIL = 'kinalelezacarias@gmail.com';

export function formatKz(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('pt-PT')} Kz`;
}

export function getShippingCostKz(province: string, subtotalKz: number): number {
  if (subtotalKz >= 150000) return 0;
  return province === 'Luanda' ? 3500 : 7500;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}
