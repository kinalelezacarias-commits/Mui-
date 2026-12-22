import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Session signing key (env var preferred, random per-process fallback in memory)
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

// In-memory claimed admin fallback (only used when ADMIN_PHONE/ADMIN_PASSWORD env vars are unset)
interface ClaimedAdmin {
  phone: string;
  salt: string;
  passwordHash: string;
}
let claimedAdmin: ClaimedAdmin | null = null;

// Basic login rate limiter (max 8 attempts / 10 min per IP)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 8) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clearRateLimit(key: string): void {
  loginAttempts.delete(key);
}

function normalizePhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\D/g, '').slice(0, 15);
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
}

function signSessionToken(phone: string): string {
  const payload = Buffer.from(
    JSON.stringify({ phone, role: 'admin', exp: Date.now() + SESSION_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { phone: string; role: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      phone?: string;
      role?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp || parsed.role !== 'admin' || !parsed.phone) {
      return null;
    }
    return { phone: parsed.phone, role: parsed.role };
  } catch {
    return null;
  }
}

function getEnvAdminCredentials(): { phone: string; password: string } | null {
  const phone = normalizePhone(process.env.ADMIN_PHONE || '');
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  if (phone && password) {
    return { phone, password };
  }
  return null;
}

function getAuthMode(): 'env' | 'claimed' | 'setup' {
  if (getEnvAdminCredentials()) return 'env';
  if (claimedAdmin) return 'claimed';
  return 'setup';
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const VALID_CATEGORIES = new Set([
  'vestidos',
  'blusas',
  'calcas',
  'saias',
  'casacos',
  'conjuntos',
  'lingerie',
  'acessorios',
  'calcado',
]);

const VALID_PAYMENT_METHODS = new Set([
  'multicaixa_express',
  'referencia',
  'transferencia',
  'entrega',
]);

const VALID_ORDER_STATUSES = new Set([
  'pendente',
  'confirmada',
  'em_preparacao',
  'enviada',
  'entregue',
  'cancelada',
]);

interface StoreProduct {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  priceKz: number;
  originalPriceKz: number;
  discountPercent: number;
  stock: number;
  sizes: string[];
  colors: string[];
  imageUrl: string;
  imagePosition: string;
  featured: boolean;
  isNew: boolean;
  onSale: boolean;
  material: string;
}

interface StoreOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  province: string;
  municipality: string;
  address: string;
  paymentMethod: string;
  paymentReference: string;
  status: string;
  subtotalKz: number;
  shippingKz: number;
  totalKz: number;
  items: Array<{
    productId: string;
    title: string;
    priceKz: number;
    quantity: number;
    size: string;
    color: string;
    imageUrl: string;
  }>;
  notes: string;
  createdAt: string;
}

interface StoreSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

interface StoreCustomer {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  province: string;
}

// Initial live catalog (string paths only — never import .jpg in server.ts)
let products: StoreProduct[] = [
  {
    id: 'muie-vestido-elegante-midi',
    title: 'Vestido Elegante Midi',
    slug: 'vestido-elegante-midi',
    category: 'vestidos',
    description:
      'Vestido midi de corte esculpido em crepe encorpado bordô, com decote coração e alças estruturadas. Uma peça assinatura da Muié criada para jantares, eventos e noites memoráveis em Luanda.',
    priceKz: 42000,
    originalPriceKz: 52500,
    discountPercent: 20,
    stock: 14,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: ['Bordô', 'Preto'],
    imageUrl: '/src/assets/images/prod_dress_burgundy_1797887323742.jpg',
    imagePosition: 'object-[50%_18%]',
    featured: true,
    isNew: true,
    onSale: true,
    material: 'Crepe premium com forro em cetim suave',
  },
  {
    id: 'muie-blusa-classica-premium',
    title: 'Blusa Clássica Premium',
    slug: 'blusa-classica-premium',
    category: 'blusas',
    description:
      'Camisa clássica em seda marfim com mangas balão e punhos alongados. Combina naturalidade executiva com feminilidade requintada para elevar qualquer look de trabalho ou jantar.',
    priceKz: 28500,
    originalPriceKz: 33500,
    discountPercent: 15,
    stock: 22,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Marfim', 'Preto', 'Champagne'],
    imageUrl: '/src/assets/images/prod_blouse_ivory_1797887323101.jpg',
    imagePosition: 'object-[50%_15%]',
    featured: true,
    isNew: false,
    onSale: true,
    material: 'Mistura de seda acetinada e algodão egípcio',
  },
  {
    id: 'muie-fato-senhora-chic',
    title: 'Fato de Senhora Chic',
    slug: 'fato-de-senhora-chic',
    category: 'conjuntos',
    description:
      'Conjunto de duas peças em alfaiataria champagne: blazer trespassado de ombros definidos e calças de cintura alta com pregas frontais. Poder e elegância em perfeita harmonia.',
    priceKz: 67500,
    originalPriceKz: 90000,
    discountPercent: 25,
    stock: 9,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Bege', 'Champagne', 'Preto'],
    imageUrl: '/src/assets/images/prod_suit_champagne_1797887324182.jpg',
    imagePosition: 'object-[50%_12%]',
    featured: true,
    isNew: true,
    onSale: true,
    material: 'Alfaiataria italiana respirável',
  },
  {
    id: 'muie-blazer-veludo-noir',
    title: 'Vestido Blazer Veludo Noir',
    slug: 'vestido-blazer-veludo-noir',
    category: 'casacos',
    description:
      'Vestido-blazer em veludo preto profundo com lapelas acetinadas e botões dourados escovados. Uma silhueta marcante para eventos de gala e recepções noturnas exclusivas.',
    priceKz: 78000,
    originalPriceKz: 95000,
    discountPercent: 18,
    stock: 7,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: ['Preto'],
    imageUrl: '/src/assets/images/welcome_model_left_1797887322202.jpg',
    imagePosition: 'object-[50%_18%]',
    featured: true,
    isNew: true,
    onSale: true,
    material: 'Veludo de algodão nobre com botões latão',
  },
  {
    id: 'muie-vestido-gala-champagne',
    title: 'Vestido Gala Seda Champagne',
    slug: 'vestido-gala-seda-champagne',
    category: 'vestidos',
    description:
      'Vestido longo drapeado em seda champagne e marfim com fenda fluida e detalhes bordados dourados. Confeccionado para noites inesquecíveis, casamentos e galas de prestígio.',
    priceKz: 118000,
    originalPriceKz: 135000,
    discountPercent: 13,
    stock: 5,
    sizes: ['S', 'M', 'L'],
    colors: ['Champagne', 'Dourado'],
    imageUrl: '/src/assets/images/welcome_model_right_1797887323073.jpg',
    imagePosition: 'object-[66%_22%]',
    featured: false,
    isNew: true,
    onSale: true,
    material: 'Seda pura com bordado artesanal',
  },
  {
    id: 'muie-calca-alfaiataria-preta',
    title: 'Calça Alfaiataria Cintura Alta',
    slug: 'calca-alfaiataria-cintura-alta',
    category: 'calcas',
    description:
      'Calças de cintura alta com corte afunilado e vinco frontal impecável em crepe preto profundo. Uma base indispensável no guarda-roupa executivo e sofisticado.',
    priceKz: 34000,
    originalPriceKz: 0,
    discountPercent: 0,
    stock: 18,
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Preto', 'Bege'],
    imageUrl: '/src/assets/images/prod_blouse_ivory_1797887323101.jpg',
    imagePosition: 'object-[50%_68%]',
    featured: false,
    isNew: true,
    onSale: false,
    material: 'Crepe de alfaiataria com elastano',
  },
  {
    id: 'muie-saia-midi-estruturada',
    title: 'Saia Midi Clássica Bordô',
    slug: 'saia-midi-classica-bordo',
    category: 'saias',
    description:
      'Saia lápis de comprimento midi em tom bordô rico com fenda traseira discreta e caimento modelador. Elegância imediata para combinar com camisas em seda marfim.',
    priceKz: 31500,
    originalPriceKz: 38000,
    discountPercent: 17,
    stock: 12,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: ['Bordô', 'Preto', 'Bege'],
    imageUrl: '/src/assets/images/prod_dress_burgundy_1797887323742.jpg',
    imagePosition: 'object-[50%_65%]',
    featured: false,
    isNew: false,
    onSale: true,
    material: 'Crepe estruturado com fecho invisível',
  },
  {
    id: 'muie-blazer-imperio-luanda',
    title: 'Blazer Império Bege Areia',
    slug: 'blazer-imperio-bege-areia',
    category: 'casacos',
    description:
      'Blazer alongado em tom bege areia com botões forrados e lapela clássica. Pensado para transitar do escritório à baía de Luanda com distinção e leveza.',
    priceKz: 49500,
    originalPriceKz: 0,
    discountPercent: 0,
    stock: 11,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Bege', 'Champagne', 'Preto'],
    imageUrl: '/src/assets/images/prod_suit_champagne_1797887324182.jpg',
    imagePosition: 'object-[50%_24%]',
    featured: false,
    isNew: true,
    onSale: false,
    material: 'Lã fria com forro acetinado respirável',
  },
  {
    id: 'muie-conjunto-noir-exclusivo',
    title: 'Conjunto Executivo Noir',
    slug: 'conjunto-executivo-noir',
    category: 'conjuntos',
    description:
      'Blazer preto estruturado combinado com top minimalista e calça de corte fluido. O uniforme de confiança e autoridade feminina com acabamento de luxo.',
    priceKz: 72000,
    originalPriceKz: 85000,
    discountPercent: 15,
    stock: 8,
    sizes: ['S', 'M', 'L'],
    colors: ['Preto'],
    imageUrl: '/src/assets/images/hero_muie_campaign_1797887323701.jpg',
    imagePosition: 'object-[82%_20%]',
    featured: false,
    isNew: true,
    onSale: true,
    material: 'Gabardine premium acetinada',
  },
  {
    id: 'muie-lingerie-cetim-champagne',
    title: 'Conjunto Lingerie Seda Dourada',
    slug: 'conjunto-lingerie-seda-dourada',
    category: 'lingerie',
    description:
      'Conjunto íntimo refinado em cetim champagne com detalhes em renda fina delicada. Conforto suave sobre a pele e sensualidade discreta.',
    priceKz: 24500,
    originalPriceKz: 0,
    discountPercent: 0,
    stock: 16,
    sizes: ['XS', 'S', 'M', 'L'],
    colors: ['Champagne', 'Bordô', 'Preto'],
    imageUrl: '/src/assets/images/welcome_model_right_1797887323073.jpg',
    imagePosition: 'object-[58%_48%]',
    featured: false,
    isNew: true,
    onSale: false,
    material: 'Cetim de seda e renda francesa',
  },
  {
    id: 'muie-carteira-estruturada-noir',
    title: 'Carteira Estruturada Ouro & Preto',
    slug: 'carteira-estruturada-ouro-preto',
    category: 'acessorios',
    description:
      'Carteira compacta estruturada em pele sintética premium preta com fecho metálico dourado e corrente delicada. Compacta no tamanho, monumental na presença.',
    priceKz: 39000,
    originalPriceKz: 46000,
    discountPercent: 15,
    stock: 15,
    sizes: ['Único'],
    colors: ['Preto', 'Bege', 'Dourado'],
    imageUrl: '/src/assets/images/hero_muie_campaign_1797887323701.jpg',
    imagePosition: 'object-[86%_72%]',
    featured: false,
    isNew: false,
    onSale: true,
    material: 'Pele ecológica granulada com ferragens douradas',
  },
  {
    id: 'muie-mule-salto-fino-noir',
    title: 'Mule Salto Fino Clássico',
    slug: 'mule-salto-fino-classico',
    category: 'calcado',
    description:
      'Mule de bico fino em acabamento preto acetinado com salto kitten elegante. Conforto refinado para longas noites e reuniões exigentes.',
    priceKz: 44000,
    originalPriceKz: 0,
    discountPercent: 0,
    stock: 10,
    sizes: ['36', '37', '38', '39', '40'],
    colors: ['Preto', 'Bege'],
    imageUrl: '/src/assets/images/prod_blouse_ivory_1797887323101.jpg',
    imagePosition: 'object-[42%_94%]',
    featured: false,
    isNew: true,
    onSale: false,
    material: 'Couro sintético nobre com palmilha almofadada',
  },
];

const DATA_DIR = path.resolve(__dirname, 'data');
const PRODUCTS_STORE_PATH = path.join(DATA_DIR, 'products.json');
const ORDERS_STORE_PATH = path.join(DATA_DIR, 'orders.json');
const SUBSCRIBERS_STORE_PATH = path.join(DATA_DIR, 'subscribers.json');
const CUSTOMERS_STORE_PATH = path.join(DATA_DIR, 'customers.json');

function loadPersistedJson<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`Não foi possível ler ${path.basename(filePath)}:`, err);
    return null;
  }
}

function savePersistedJson(filePath: string, data: unknown): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    console.warn(`Não foi possível gravar ${path.basename(filePath)}:`, err);
  }
}

function savePersistedProducts(list: StoreProduct[]): void {
  savePersistedJson(PRODUCTS_STORE_PATH, list);
}

const persistedProducts = loadPersistedJson<StoreProduct[]>(PRODUCTS_STORE_PATH);
if (Array.isArray(persistedProducts) && persistedProducts.length > 0) {
  products = persistedProducts;
}

const orders: StoreOrder[] = [];
const persistedOrders = loadPersistedJson<StoreOrder[]>(ORDERS_STORE_PATH);
if (Array.isArray(persistedOrders)) {
  orders.push(...persistedOrders);
}

const subscribers: StoreSubscriber[] = [];
const persistedSubscribers = loadPersistedJson<StoreSubscriber[]>(SUBSCRIBERS_STORE_PATH);
if (Array.isArray(persistedSubscribers)) {
  subscribers.push(...persistedSubscribers);
}

const customers = new Map<string, StoreCustomer>();
const persistedCustomers = loadPersistedJson<Array<[string, StoreCustomer]>>(CUSTOMERS_STORE_PATH);
if (Array.isArray(persistedCustomers)) {
  for (const entry of persistedCustomers) {
    if (Array.isArray(entry) && entry.length === 2 && typeof entry[0] === 'string' && entry[1]) {
      customers.set(entry[0], entry[1]);
    }
  }
}

function savePersistedOrders(): void {
  savePersistedJson(ORDERS_STORE_PATH, orders);
}

function savePersistedSubscribers(): void {
  savePersistedJson(SUBSCRIBERS_STORE_PATH, subscribers);
}

function savePersistedCustomers(): void {
  savePersistedJson(CUSTOMERS_STORE_PATH, Array.from(customers.entries()));
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function getShippingCostKz(province: string, subtotalKz: number): number {
  if (subtotalKz >= 150000) return 0;
  return province === 'Luanda' ? 3500 : 7500;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Baseline security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware enforcing Bearer admin session token
function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sessão administrativa necessária.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    return;
  }
  next();
}

// ---------- ADMIN AUTH ROUTES ----------

app.get('/api/admin/status', (_req: Request, res: Response) => {
  res.json({ mode: getAuthMode() });
});

app.post('/api/admin/setup', (req: Request, res: Response) => {
  if (getAuthMode() !== 'setup') {
    res.status(403).json({ error: 'O acesso administrativo já foi configurado.' });
    return;
  }
  const phone = normalizePhone(req.body?.phone);
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

  if (phone.length < 9) {
    res.status(400).json({ error: 'Indique um número de telefone válido (mínimo 9 dígitos).' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'A palavra-passe deve ter pelo menos 8 caracteres.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
  claimedAdmin = { phone, salt, passwordHash: hash };
  const token = signSessionToken(phone);
  res.status(201).json({ token, phone, mode: 'claimed' });
});

app.post('/api/admin/login', (req: Request, res: Response) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Demasiadas tentativas. Aguarde alguns minutos.' });
    return;
  }

  const phone = normalizePhone(req.body?.phone);
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

  if (!phone || !password) {
    res.status(400).json({ error: 'Preencha o número de telefone e a palavra-passe.' });
    return;
  }

  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    const phoneOk = safeEqualText(phone, envCreds.phone);
    const passOk = safeEqualText(password, envCreds.password);
    if (!phoneOk || !passOk) {
      res.status(401).json({ error: 'Número ou palavra-passe incorretos.' });
      return;
    }
    clearRateLimit(ip);
    const token = signSessionToken(phone);
    res.json({ token, phone, mode: 'env' });
    return;
  }

  if (claimedAdmin) {
    const phoneOk = safeEqualText(phone, claimedAdmin.phone);
    const attempt = hashPassword(password, claimedAdmin.salt);
    const passOk = safeEqualText(attempt.hash, claimedAdmin.passwordHash);
    if (!phoneOk || !passOk) {
      res.status(401).json({ error: 'Número ou palavra-passe incorretos.' });
      return;
    }
    clearRateLimit(ip);
    const token = signSessionToken(phone);
    res.json({ token, phone, mode: 'claimed' });
    return;
  }

  res.status(409).json({ error: 'Configure primeiro as credenciais de administradora.' });
});

app.post('/api/admin/logout', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.get('/api/admin/me', requireAdmin, (_req: Request, res: Response) => {
  res.json({ authenticated: true });
});

// ---------- PUBLIC STOREFRONT ROUTES ----------

app.get('/api/products', (_req: Request, res: Response) => {
  res.json({ products });
});

app.post('/api/orders', (req: Request, res: Response) => {
  const body = req.body || {};
  const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 120) : '';
  const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim().slice(0, 180) : '';
  const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim().slice(0, 40) : '';
  const province = typeof body.province === 'string' ? body.province.trim().slice(0, 60) : 'Luanda';
  const municipality = typeof body.municipality === 'string' ? body.municipality.trim().slice(0, 80) : province;
  const address = typeof body.address === 'string' ? body.address.trim().slice(0, 240) : '';
  const paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod : 'multicaixa_express';
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 400) : '';
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (customerName.length < 2 || customerPhone.replace(/\D/g, '').length < 9 || address.length < 4) {
    res.status(400).json({ error: 'Preencha corretamente os dados de entrega e um número com pelo menos 9 dígitos.' });
    return;
  }
  if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
    res.status(400).json({ error: 'Método de pagamento inválido.' });
    return;
  }
  if (paymentMethod === 'entrega' && province !== 'Luanda') {
    res.status(400).json({ error: 'Pagamento na entrega está disponível apenas em Luanda.' });
    return;
  }
  if (rawItems.length === 0 || rawItems.length > 30) {
    res.status(400).json({ error: 'O carrinho está vazio ou excede o limite.' });
    return;
  }

  // Recompute prices server-side and validate total stock per product before mutating
  const validatedItems: StoreOrder['items'] = [];
  const stockDeltas = new Map<string, number>();
  let subtotalKz = 0;

  for (const item of rawItems) {
    const productId = typeof item?.productId === 'string' ? item.productId : '';
    const rawQty = Number(item?.quantity);
    if (!Number.isFinite(rawQty) || rawQty < 1) {
      res.status(400).json({ error: 'Quantidade inválida no carrinho.' });
      return;
    }
    const quantity = Math.max(1, Math.min(20, Math.floor(rawQty)));
    const size = typeof item?.size === 'string' && item.size.trim() ? item.size.trim().slice(0, 20) : 'M';
    const color = typeof item?.color === 'string' && item.color.trim() ? item.color.trim().slice(0, 30) : 'Preto';
    const product = products.find((p) => p.id === productId);
    if (!product) {
      res.status(400).json({ error: 'Um dos produtos no carrinho já não existe.' });
      return;
    }
    const nextRequested = (stockDeltas.get(product.id) || 0) + quantity;
    if (product.stock < nextRequested) {
      res.status(409).json({ error: `Stock insuficiente para ${product.title}.` });
      return;
    }
    stockDeltas.set(product.id, nextRequested);
    subtotalKz += product.priceKz * quantity;
    validatedItems.push({
      productId: product.id,
      title: product.title,
      priceKz: product.priceKz,
      quantity,
      size,
      color,
      imageUrl: product.imageUrl,
    });
  }

  for (const [productId, delta] of stockDeltas.entries()) {
    const product = products.find((p) => p.id === productId);
    if (product) product.stock = Math.max(0, product.stock - delta);
  }
  savePersistedProducts(products);

  const shippingKz = getShippingCostKz(province, subtotalKz);
  const totalKz = subtotalKz + shippingKz;
  const orderNumber = `MUIE-${Math.floor(1000 + Math.random() * 9000)}`;
  const paymentReference =
    paymentMethod === 'referencia'
      ? `${Math.floor(100 + Math.random() * 899)} ${Math.floor(100 + Math.random() * 899)} ${Math.floor(100 + Math.random() * 899)}`
      : '';

  const newOrder: StoreOrder = {
    id: `ord-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
    orderNumber,
    userId: typeof body.userId === 'string' ? body.userId.slice(0, 128) : 'guest',
    customerName,
    customerEmail,
    customerPhone,
    province,
    municipality,
    address,
    paymentMethod,
    paymentReference,
    status: 'pendente',
    subtotalKz,
    shippingKz,
    totalKz,
    items: validatedItems,
    notes,
    createdAt: new Date().toISOString(),
  };

  orders.unshift(newOrder);
  savePersistedOrders();

  const custKey = customerEmail || customerPhone;
  if (custKey) {
    customers.set(custKey, {
      uid: newOrder.userId === 'guest' ? `cust-${normalizePhone(customerPhone)}` : newOrder.userId,
      displayName: customerName,
      email: customerEmail || '—',
      phone: customerPhone,
      province,
    });
    savePersistedCustomers();
  }

  res.status(201).json({ order: newOrder });
});

app.post('/api/newsletter', (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 180) : '';
  if (!email.includes('@') || email.length < 5) {
    res.status(400).json({ error: 'Indique um e-mail válido.' });
    return;
  }
  if (!subscribers.some((s) => s.email === email)) {
    subscribers.unshift({
      id: `sub-${Date.now().toString(36)}`,
      email,
      createdAt: new Date().toISOString(),
    });
    savePersistedSubscribers();
  }
  res.status(201).json({ ok: true });
});

// ---------- PROTECTED ADMIN ROUTES ----------

app.get('/api/admin/overview', requireAdmin, (_req: Request, res: Response) => {
  res.json({
    products,
    orders,
    customers: Array.from(customers.values()),
    subscribers,
  });
});

app.post('/api/admin/products', requireAdmin, (req: Request, res: Response) => {
  const body = req.body || {};
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
  const category = typeof body.category === 'string' ? body.category : '';
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 1200) : '';
  const priceKz = Number(body.priceKz);
  const originalPriceKz = Math.max(0, Number(body.originalPriceKz) || 0);
  const stock = Math.max(0, Math.floor(Number(body.stock) || 0));
  const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';

  if (
    !title ||
    !VALID_CATEGORIES.has(category) ||
    !Number.isFinite(priceKz) ||
    priceKz <= 0 ||
    priceKz > 100000000 ||
    !isSafeImageUrl(imageUrl)
  ) {
    res.status(400).json({ error: 'Dados do produto inválidos.' });
    return;
  }

  const onSale = Boolean(body.onSale);
  const discountPercent =
    onSale && originalPriceKz > priceKz
      ? Math.round(((originalPriceKz - priceKz) / originalPriceKz) * 100)
      : onSale
      ? Math.max(0, Math.min(90, Math.floor(Number(body.discountPercent) || 0)))
      : 0;

  const sizes = Array.isArray(body.sizes)
    ? body.sizes.filter((s: unknown) => typeof s === 'string').slice(0, 12)
    : ['M'];
  const colors = Array.isArray(body.colors)
    ? body.colors.filter((c: unknown) => typeof c === 'string').slice(0, 10)
    : ['Preto'];

  const product: StoreProduct = {
    id: `prod-${slugify(title).slice(0, 28)}-${Date.now().toString(36)}`,
    title,
    slug: slugify(title) || `peca-${Date.now().toString(36)}`,
    category,
    description: description || `${title} — Coleção exclusiva MUIÉ Angola.`,
    priceKz: Math.round(priceKz),
    originalPriceKz: Math.round(originalPriceKz),
    discountPercent,
    stock,
    sizes: sizes.length > 0 ? sizes : ['M'],
    colors: colors.length > 0 ? colors : ['Preto'],
    imageUrl,
    imagePosition: typeof body.imagePosition === 'string' ? body.imagePosition.slice(0, 60) : 'object-[50%_18%]',
    featured: Boolean(body.featured),
    isNew: Boolean(body.isNew),
    onSale,
    material: typeof body.material === 'string' ? body.material.trim().slice(0, 120) : '',
  };

  products.unshift(product);
  savePersistedProducts(products);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
  const id = req.params.id;
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Produto não encontrado.' });
    return;
  }

  const body = req.body || {};
  const existing = products[idx];
  const title =
    body.title !== undefined
      ? typeof body.title === 'string'
        ? body.title.trim().slice(0, 120)
        : ''
      : existing.title;
  if (!title) {
    res.status(400).json({ error: 'Indique um nome válido para a peça.' });
    return;
  }
  const category = typeof body.category === 'string' && VALID_CATEGORIES.has(body.category)
    ? body.category
    : existing.category;
  let priceKz = existing.priceKz;
  if (body.priceKz !== undefined) {
    const parsedPrice = Number(body.priceKz);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 100000000) {
      res.status(400).json({ error: 'Indique um preço válido entre 1 Kz e 100.000.000 Kz.' });
      return;
    }
    priceKz = Math.round(parsedPrice);
  }
  const originalPriceKz = body.originalPriceKz !== undefined && Number.isFinite(Number(body.originalPriceKz))
    ? Math.max(0, Math.min(100000000, Math.round(Number(body.originalPriceKz))))
    : existing.originalPriceKz;
  const stock = body.stock !== undefined && Number.isFinite(Number(body.stock))
    ? Math.max(0, Math.min(100000, Math.floor(Number(body.stock))))
    : existing.stock;
  let imageUrl = existing.imageUrl;
  if (body.imageUrl !== undefined) {
    if (typeof body.imageUrl !== 'string' || !isSafeImageUrl(body.imageUrl)) {
      res.status(400).json({ error: 'URL da fotografia inválido.' });
      return;
    }
    imageUrl = body.imageUrl.trim();
  }

  const onSale = typeof body.onSale === 'boolean' ? body.onSale : existing.onSale;
  const discountPercent =
    onSale && originalPriceKz > priceKz
      ? Math.round(((originalPriceKz - priceKz) / originalPriceKz) * 100)
      : 0;

  products[idx] = {
    ...existing,
    title,
    slug: slugify(title) || existing.slug,
    category,
    description:
      typeof body.description === 'string'
        ? body.description.trim().slice(0, 1200)
        : existing.description,
    priceKz,
    originalPriceKz,
    discountPercent,
    stock,
    sizes: Array.isArray(body.sizes) && body.sizes.length > 0
      ? body.sizes.filter((s: unknown) => typeof s === 'string').slice(0, 12)
      : existing.sizes,
    colors: Array.isArray(body.colors) && body.colors.length > 0
      ? body.colors.filter((c: unknown) => typeof c === 'string').slice(0, 10)
      : existing.colors,
    imageUrl,
    imagePosition:
      typeof body.imagePosition === 'string'
        ? body.imagePosition.slice(0, 60)
        : existing.imagePosition,
    featured: typeof body.featured === 'boolean' ? body.featured : existing.featured,
    isNew: typeof body.isNew === 'boolean' ? body.isNew : existing.isNew,
    onSale,
    material:
      typeof body.material === 'string'
        ? body.material.trim().slice(0, 120)
        : existing.material,
  };

  savePersistedProducts(products);
  res.json({ product: products[idx] });
});

app.delete('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
  const id = req.params.id;
  const next = products.filter((p) => p.id !== id);
  if (next.length === products.length) {
    res.status(404).json({ error: 'Produto não encontrado.' });
    return;
  }
  products = next;
  savePersistedProducts(products);
  res.json({ ok: true });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req: Request, res: Response) => {
  const id = req.params.id;
  const status = typeof req.body?.status === 'string' ? req.body.status : '';
  if (!VALID_ORDER_STATUSES.has(status)) {
    res.status(400).json({ error: 'Estado de encomenda inválido.' });
    return;
  }
  const order = orders.find((o) => o.id === id);
  if (!order) {
    res.status(404).json({ error: 'Encomenda não encontrada.' });
    return;
  }
  order.status = status;
  savePersistedOrders();
  res.json({ order });
});

app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Rota da API não encontrada.' });
});

// ---------- VITE DEV / STATIC PROD ----------

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MUIÉ server listening on http://localhost:${PORT}`);
  });
}

void startServer();
