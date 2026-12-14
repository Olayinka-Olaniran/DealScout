/**
 * DealScout database layer (JSON file backend).
 *
 * Real persistence (catalogue, cart, alerts) lives in data/db.json.
 * In-memory fallback for dev/test environments where the file cannot be
 * written. Swap this file for a hosted DB later — callers use the same
 * exported functions.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Product, Price } from '../data/products';
import type { Platform } from '../data/platforms';
import { PLATFORMS } from '../data/platforms';
import { loadSeedProducts } from './seed';

export interface CartItem {
  id: string;
  productId: string;
  offerId: string;
  platformId: string;
  platformName: string;
  productName: string;
  title: string;
  price: number;
  currency: string;
  condition: string;
  productUrl: string;
  image: string;
  quantity: number;
  addedAt: string;
}

export interface Cart {
  id: string;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AlertRecord {
  id: string;
  productId: string;
  productName: string;
  email: string;
  currentBest: number;
  createdAt: string;
  isActive: boolean;
  /** set when tracked from a signed-in account */
  userId?: string;
  /** live-offer snapshot fields (for Track from live search) */
  platformName?: string;
  productUrl?: string;
  image?: string;
  condition?: string;
  currency?: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'admin';
  /** cart id owned by this account (carts are keyed by this) */
  cartId: string;
  createdAt: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

/** Public "list a product" submission — pending admin review. */
export interface ReviewListing {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  name: string;
  description: string;
  category: string;
  brand?: string;
  image?: string;
  tags: string[];
  offer: {
    platformId: string;
    platformName: string;
    currentPrice: number;
    originalPrice?: number;
    productUrl: string;
    condition: string;
    conditionNote?: string;
    rating?: number;
    sellerNote?: string;
    reviewQuality: string;
  };
  submitterEmail: string;
  submitterName?: string;
  submitterUserId?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  /** product id created on approval */
  productId?: string;
}

export interface DbState {
  products: Product[];
  carts: Cart[];
  alerts: AlertRecord[];
  platforms: Platform[];
  users?: UserRecord[];
  sessions?: SessionRecord[];
  reviewListings?: ReviewListing[];
}

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

function defaultState(): DbState {
  return {
    // seeded from the curated catalogue at first boot (see seedProducts)
    products: [],
    carts: [],
    alerts: [],
    platforms: PLATFORMS,
    users: [],
    sessions: [],
    reviewListings: [],
  };
}

function ensureCollections(state: DbState): DbState {
  if (!Array.isArray(state.users)) state.users = [];
  if (!Array.isArray(state.sessions)) state.sessions = [];
  if (!Array.isArray(state.reviewListings)) state.reviewListings = [];
  // Drop expired sessions opportunistically.
  const now = Date.now();
  const before = state.sessions.length;
  state.sessions = state.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  if (state.sessions.length !== before) writeDb(state);
  return state;
}

let memoryState: DbState | null = null;

function readDb(): DbState {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as DbState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.carts)) {
        // Seed a fresh file that was created before seeding existed.
        if (parsed.products.length === 0) {
          parsed.products = loadSeedProducts();
          if (parsed.products.length > 0) writeDb(parsed);
        }
        ensureCollections(parsed);
        memoryState = parsed;
        return parsed;
      }
    }
  } catch {
    // fall through to in-memory
  }
  if (!memoryState) {
    memoryState = defaultState();
    memoryState.products = loadSeedProducts();
    if (memoryState.products.length > 0) writeDb(memoryState);
  }
  ensureCollections(memoryState);
  return memoryState;
}

function writeDb(state: DbState): void {
  memoryState = state;
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // in-memory only (e.g. read-only serverless fs) — still functional this request
  }
}

// ---------- Products ----------

export function getProducts(): Product[] {
  return readDb().products;
}

export function getProductById(id: string): Product | undefined {
  return readDb().products.find((p) => p.id === id);
}

export function getProductBySlug(slug: string): Product | undefined {
  return readDb().products.find((p) => p.id === slug);
}

export function saveProduct(product: Product): Product {
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === product.id);
  const now = new Date().toISOString();
  if (idx >= 0) {
    db.products[idx] = { ...product, prices: product.prices.map((pr) => ({ ...pr, lastUpdated: now })), bestPrice: product.bestPrice, averagePrice: product.averagePrice };
  } else {
    db.products.push(product);
  }
  writeDb(db);
  return product;
}

export function deleteProduct(id: string): boolean {
  const db = readDb();
  const before = db.products.length;
  db.products = db.products.filter((p) => p.id !== id);
  writeDb(db);
  return db.products.length < before;
}

export function upsertOffer(productId: string, offer: Price): Product | undefined {
  const db = readDb();
  const product = db.products.find((p) => p.id === productId);
  if (!product) return undefined;
  const idx = product.prices.findIndex((pr) => pr.productUrl === offer.productUrl);
  if (idx >= 0) product.prices[idx] = offer;
  else product.prices.push(offer);
  recompute(product);
  writeDb(db);
  return product;
}

export function deleteOffer(productId: string, url: string): Product | undefined {
  const db = readDb();
  const product = db.products.find((p) => p.id === productId);
  if (!product) return undefined;
  product.prices = product.prices.filter((pr) => pr.productUrl !== url);
  if (product.prices.length === 0) return undefined;
  recompute(product);
  writeDb(db);
  return product;
}

export function recompute(product: Product): void {
  const sorted = [...product.prices].sort((a, b) => a.currentPrice - b.currentPrice);
  product.bestPrice = sorted[0];
  product.averagePrice = Math.round(product.prices.reduce((s, p) => s + p.currentPrice, 0) / product.prices.length);
}

// ---------- Carts ----------

export function getCart(id: string): Cart {
  const db = readDb();
  let cart = db.carts.find((c) => c.id === id);
  if (!cart) {
    cart = { id, items: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    db.carts.push(cart);
    writeDb(db);
  }
  return cart;
}

export function addToCart(cartId: string, item: Omit<CartItem, 'id' | 'addedAt'>): Cart {
  const db = readDb();
  const cart = getCart(cartId);
  const existing = cart.items.find((i) => i.offerId === item.offerId);
  if (existing) {
    existing.quantity += item.quantity;
  } else {
    cart.items.push({
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      addedAt: new Date().toISOString(),
    });
  }
  cart.updatedAt = new Date().toISOString();
  writeDb(db);
  return cart;
}

export function updateCartItem(cartId: string, itemId: string, quantity: number): Cart {
  const db = readDb();
  const cart = getCart(cartId);
  const item = cart.items.find((i) => i.id === itemId);
  if (item) item.quantity = Math.max(1, quantity);
  cart.updatedAt = new Date().toISOString();
  writeDb(db);
  return cart;
}

export function removeCartItem(cartId: string, itemId: string): Cart {
  const db = readDb();
  const cart = getCart(cartId);
  cart.items = cart.items.filter((i) => i.id !== itemId);
  cart.updatedAt = new Date().toISOString();
  writeDb(db);
  return cart;
}

export function clearCart(cartId: string): Cart {
  const db = readDb();
  const cart = getCart(cartId);
  cart.items = [];
  cart.updatedAt = new Date().toISOString();
  writeDb(db);
  return cart;
}

// ---------- Alerts ----------

export function getAlerts(): AlertRecord[] {
  return readDb().alerts;
}

export function getAlertsByUser(userId: string): AlertRecord[] {
  return readDb().alerts.filter((a) => a.userId === userId);
}

export function getAlertsByEmail(email: string): AlertRecord[] {
  const needle = email.trim().toLowerCase();
  return readDb().alerts.filter((a) => a.email.toLowerCase() === needle);
}

export function createAlert(input: Omit<AlertRecord, 'id' | 'createdAt' | 'isActive'>): AlertRecord {
  const db = readDb();
  const record: AlertRecord = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    isActive: true,
  };
  db.alerts.unshift(record);
  writeDb(db);
  return record;
}

export function deleteAlert(id: string): boolean {
  const db = readDb();
  const before = db.alerts.length;
  db.alerts = db.alerts.filter((a) => a.id !== id);
  writeDb(db);
  return db.alerts.length < before;
}

// ---------- Users & sessions ----------

export function getUsers(): UserRecord[] {
  return readDb().users || [];
}

export function getUserById(id: string): UserRecord | undefined {
  return (readDb().users || []).find((u) => u.id === id);
}

export function getUserByEmail(email: string): UserRecord | undefined {
  const needle = email.trim().toLowerCase();
  return (readDb().users || []).find((u) => u.email.toLowerCase() === needle);
}

export function createUser(input: Omit<UserRecord, 'id' | 'createdAt' | 'cartId'>): UserRecord {
  const db = readDb();
  const user: UserRecord = {
    ...input,
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    cartId: `user-cart-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  db.users = db.users || [];
  db.users.push(user);
  writeDb(db);
  // Each account gets its own cart row.
  getCart(user.cartId);
  return user;
}

export function createSession(userId: string, token: string, ttlMs: number): SessionRecord {
  const db = readDb();
  db.sessions = db.sessions || [];
  const now = new Date();
  const session: SessionRecord = {
    token,
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttlMs).toISOString(),
  };
  db.sessions.push(session);
  writeDb(db);
  return session;
}

export function getSession(token: string): SessionRecord | undefined {
  const session = (readDb().sessions || []).find((s) => s.token === token);
  if (!session) return undefined;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    deleteSession(token);
    return undefined;
  }
  return session;
}

export function deleteSession(token: string): boolean {
  const db = readDb();
  const before = (db.sessions || []).length;
  db.sessions = (db.sessions || []).filter((s) => s.token !== token);
  writeDb(db);
  return db.sessions.length < before;
}

export function getAllSessionsForUser(userId: string): SessionRecord[] {
  return (readDb().sessions || []).filter((s) => s.userId === userId);
}

export function deleteSessionsForUser(userId: string): number {
  const db = readDb();
  const before = (db.sessions || []).length;
  db.sessions = (db.sessions || []).filter((s) => s.userId !== userId);
  const removed = before - db.sessions.length;
  if (removed > 0) writeDb(db);
  return removed;
}

// ---------- Review listings (public submissions) ----------

export function getReviewListings(): ReviewListing[] {
  return [...(readDb().reviewListings || [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function getReviewListingById(id: string): ReviewListing | undefined {
  return (readDb().reviewListings || []).find((r) => r.id === id);
}

export function createReviewListing(
  input: Omit<ReviewListing, 'id' | 'status' | 'createdAt'>,
): ReviewListing {
  const db = readDb();
  db.reviewListings = db.reviewListings || [];
  const listing: ReviewListing = {
    ...input,
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  db.reviewListings.push(listing);
  writeDb(db);
  return listing;
}

export function updateReviewListing(
  id: string,
  patch: Partial<ReviewListing>,
): ReviewListing | undefined {
  const db = readDb();
  const idx = (db.reviewListings || []).findIndex((r) => r.id === id);
  if (idx < 0) return undefined;
  db.reviewListings![idx] = { ...db.reviewListings![idx], ...patch };
  writeDb(db);
  return db.reviewListings![idx];
}

export function deleteReviewListing(id: string): boolean {
  const db = readDb();
  const before = (db.reviewListings || []).length;
  db.reviewListings = (db.reviewListings || []).filter((r) => r.id !== id);
  writeDb(db);
  return db.reviewListings.length < before;
}

/** Approve a submission: create (or merge into) a catalogue product. */
export function approveReviewListing(id: string, adminNote?: string): { listing: ReviewListing; product: Product } | undefined {
  const listing = getReviewListingById(id);
  if (!listing || listing.status !== 'pending') return undefined;

  const o = listing.offer;
  const now = new Date().toISOString();
  const offer: Price = {
    platformId: o.platformId,
    platformName: o.platformName,
    currentPrice: o.currentPrice,
    originalPrice: o.originalPrice,
    discountPercentage:
      o.originalPrice && o.originalPrice > o.currentPrice
        ? Math.round(((o.originalPrice - o.currentPrice) / o.originalPrice) * 100)
        : undefined,
    currency: 'NGN',
    productUrl: o.productUrl,
    affiliateUrl: o.productUrl,
    lastUpdated: now,
    inStock: true,
    condition: (['new', 'used', 'pre-owned', 'refurbished', 'unknown'].includes(o.condition)
      ? o.condition
      : 'unknown') as Price['condition'],
    conditionNote: o.conditionNote,
    rating: o.rating,
    sellerNote: o.sellerNote,
    reviewQuality: (['high', 'medium', 'low', 'unknown'].includes(o.reviewQuality)
      ? o.reviewQuality
      : 'unknown') as Price['reviewQuality'],
    sourceUrl: o.productUrl,
  };

  const slug = listing.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  const baseId = slug || listing.id;
  let product = getProductById(baseId) || getProducts().find((p) => p.name.toLowerCase() === listing.name.toLowerCase());

  if (product) {
    // Same product already listed — add this offer if it is new and recompute.
    if (!product.prices.some((pr) => pr.productUrl === offer.productUrl)) {
      product.prices.push(offer);
      recompute(product);
      saveProduct(product);
    }
  } else {
    product = {
      id: baseId,
      name: listing.name,
      description: listing.description || '',
      category: listing.category || 'Electronics',
      brand: listing.brand,
      images: [listing.image || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop'],
      prices: [offer],
      bestPrice: offer,
      averagePrice: offer.currentPrice,
      tags: listing.tags || [],
    };
    saveProduct(product);
  }

  const updated = updateReviewListing(id, {
    status: 'approved',
    reviewedAt: now,
    reviewNote: adminNote || 'Approved into the catalogue.',
    productId: product.id,
  });
  return updated ? { listing: updated, product } : undefined;
}

// ---------- Platforms ----------

export function getPlatforms(): Platform[] {
  return readDb().platforms;
}

export function getPlatformById(id: string): Platform | undefined {
  return readDb().platforms.find((p) => p.id === id);
}
