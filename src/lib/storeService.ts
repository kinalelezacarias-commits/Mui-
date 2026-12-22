import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_CATALOG } from '../data/catalog';
import {
  FavoriteItem,
  NewsletterSubscriber,
  Order,
  OrderStatus,
  Product,
  UserProfile,
  slugify,
} from '../types/store';
import { db, handleFirestoreError, OperationType } from './firebase';

export async function fetchProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Product, 'id'>),
    }));
  } catch (err) {
    console.warn('Catálogo Firestore ainda sem leitura pública ou vazio:', err);
    return [];
  }
}

export async function seedInitialCatalog(): Promise<number> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const item of INITIAL_CATALOG) {
      const ref = doc(db, path, item.id);
      batch.set(ref, {
        title: item.title,
        slug: item.slug,
        category: item.category,
        description: item.description,
        priceKz: item.priceKz,
        originalPriceKz: item.originalPriceKz ?? 0,
        discountPercent: item.discountPercent ?? 0,
        stock: item.stock,
        sizes: item.sizes,
        colors: item.colors,
        imageUrl: item.imageUrl,
        imagePosition: item.imagePosition ?? 'object-center',
        featured: item.featured,
        isNew: item.isNew,
        onSale: item.onSale,
        material: item.material ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return INITIAL_CATALOG.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveProduct(
  product: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id =
    existingId ||
    `prod-${slugify(product.title).slice(0, 32)}-${Date.now().toString(36)}`;
  const path = `products/${id}`;
  const slug = slugify(product.title) || id;

  const productData = {
    title: product.title.trim().slice(0, 120),
    slug,
    category: product.category,
    description: product.description.trim().slice(0, 1200),
    priceKz: Number(product.priceKz),
    originalPriceKz: Number(product.originalPriceKz || 0),
    discountPercent: Number(product.discountPercent || 0),
    stock: Number(product.stock),
    sizes: product.sizes.slice(0, 12),
    colors: product.colors.slice(0, 10),
    imageUrl: product.imageUrl.trim().slice(0, 500),
    imagePosition: (product.imagePosition || 'object-center').slice(0, 60),
    featured: Boolean(product.featured),
    isNew: Boolean(product.isNew),
    onSale: Boolean(product.onSale),
    material: (product.material || '').trim().slice(0, 120),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'products', id);
    if (existingId) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, productData);
      } else {
        await setDoc(ref, { ...productData, createdAt: serverTimestamp() });
      }
    } else {
      await setDoc(ref, { ...productData, createdAt: serverTimestamp() });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}): Promise<void> {
  if (!user.email) return;
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: (user.displayName || user.email.split('@')[0]).slice(0, 120),
        email: user.email.slice(0, 180),
        photoURL: (user.photoURL || '').slice(0, 500),
        province: 'Luanda',
        phone: '',
        address: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName: (user.displayName || user.email.split('@')[0]).slice(0, 120),
        photoURL: (user.photoURL || '').slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  data: { displayName: string; phone: string; province: string; address: string },
  fallbackEmail?: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      await updateDoc(userRef, {
        displayName: data.displayName.trim().slice(0, 120),
        phone: data.phone.trim().slice(0, 40),
        province: data.province.trim().slice(0, 60),
        address: data.address.trim().slice(0, 240),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid,
        displayName: (data.displayName.trim() || 'Cliente Muié').slice(0, 120),
        email: (fallbackEmail || 'cliente@muie.ao').slice(0, 180),
        phone: data.phone.trim().slice(0, 40),
        province: data.province.trim().slice(0, 60),
        address: data.address.trim().slice(0, 240),
        photoURL: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchAllCustomers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserFavorites(uid: string): Promise<FavoriteItem[]> {
  const path = `users/${uid}/favorites`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(60)));
    return snap.docs.map((d) => d.data() as FavoriteItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function toggleFavoriteInDb(
  uid: string,
  product: Product,
  isCurrentlyFavorite: boolean
): Promise<void> {
  const path = `users/${uid}/favorites/${product.id}`;
  try {
    if (isCurrentlyFavorite) {
      await deleteDoc(doc(db, 'users', uid, 'favorites', product.id));
    } else {
      await setDoc(doc(db, 'users', uid, 'favorites', product.id), {
        productId: product.id,
        title: product.title.slice(0, 120),
        priceKz: Number(product.priceKz),
        imageUrl: product.imageUrl.slice(0, 500),
        category: product.category,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(
      err,
      isCurrentlyFavorite ? OperationType.DELETE : OperationType.CREATE,
      path
    );
  }
}

export async function createOrder(
  payload: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<string> {
  const orderId = `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `orders/${orderId}`;
  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderNumber: payload.orderNumber.slice(0, 40),
      userId: payload.userId,
      customerName: payload.customerName.trim().slice(0, 120),
      customerEmail: payload.customerEmail.trim().slice(0, 180),
      customerPhone: payload.customerPhone.trim().slice(0, 40),
      province: payload.province.trim().slice(0, 60),
      municipality: payload.municipality.trim().slice(0, 80),
      address: payload.address.trim().slice(0, 240),
      paymentMethod: payload.paymentMethod,
      paymentReference: (payload.paymentReference || '').slice(0, 40),
      status: 'pendente',
      subtotalKz: Number(payload.subtotalKz),
      shippingKz: Number(payload.shippingKz),
      totalKz: Number(payload.totalKz),
      items: payload.items.slice(0, 30),
      notes: (payload.notes || '').trim().slice(0, 400),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return orderId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

function getTimestampMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'string') {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value === 'object' && value !== null) {
    const maybeTs = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') return maybeTs.toMillis();
    if (typeof maybeTs.seconds === 'number') return maybeTs.seconds * 1000;
  }
  return 0;
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }))
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Order, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const id = `sub-${normalized.replace(/[^a-z0-9]/g, '_').slice(0, 64)}`;
  const path = `newsletter/${id}`;
  try {
    await setDoc(doc(db, 'newsletter', id), {
      email: normalized.slice(0, 180),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchSubscribers(): Promise<NewsletterSubscriber[]> {
  const path = 'newsletter';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NewsletterSubscriber, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
