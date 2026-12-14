import { NextRequest, NextResponse } from 'next/server';
import { getProducts, saveProduct, deleteProduct, recompute } from '@/lib/db';
import { PLATFORMS } from '@/data/platforms';
import type { Product } from '@/data/products';
import { isAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function toProduct(input: Record<string, unknown>, existingId?: string): Product {
  const prices = Array.isArray(input.prices) ? (input.prices as Product['prices']) : [];
  const product: Product = {
    id: (input.id as string) || existingId || slugify(String(input.name || 'product')),
    name: String(input.name || 'Untitled product'),
    description: String(input.description || ''),
    category: String(input.category || 'Electronics'),
    brand: input.brand ? String(input.brand) : undefined,
    images: Array.isArray(input.images) && (input.images as string[]).length > 0
      ? (input.images as string[])
      : ['https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop'],
    prices,
    bestPrice: prices[0] as Product['bestPrice'],
    averagePrice: 0,
    tags: Array.isArray(input.tags) ? (input.tags as string[]) : [],
    specifications:
      input.specifications && typeof input.specifications === 'object'
        ? (input.specifications as Record<string, string>)
        : undefined,
  };
  if (prices.length > 0) recompute(product);
  return product;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').toLowerCase().trim();
  const category = url.searchParams.get('category') || '';
  let products = getProducts();
  if (q) {
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }
  if (category && category !== 'All') {
    products = products.filter((p) => p.category === category);
  }
  return NextResponse.json({ products, count: products.length });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin key required (x-admin-key header).' }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const product = toProduct(body as Record<string, unknown>);
  if (!product.prices || product.prices.length === 0) {
    return NextResponse.json({ error: 'A product needs at least one store offer (prices).' }, { status: 400 });
  }
  saveProduct(product);
  return NextResponse.json({ product }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin key required (x-admin-key header).' }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const id = String((body as Record<string, unknown>).id || '');
  if (!id) return NextResponse.json({ error: 'Product id is required.' }, { status: 400 });
  const product = toProduct(body as Record<string, unknown>, id);
  saveProduct(product);
  return NextResponse.json({ product });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin key required (x-admin-key header).' }, { status: 401 });
  }
  const url = new URL(req.url);
  const id = url.searchParams.get('id') || '';
  if (!id) return NextResponse.json({ error: 'Product id is required.' }, { status: 400 });
  const ok = deleteProduct(id);
  return NextResponse.json({ deleted: ok, platforms: PLATFORMS.length });
}
