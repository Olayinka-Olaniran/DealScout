import { NextRequest, NextResponse } from 'next/server';
import { getCart, addToCart, updateCartItem, removeCartItem, clearCart } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function cartIdFrom(req: NextRequest): string {
  // Signed-in users always use their account cart (survives across devices).
  const user = getSessionUser(req);
  if (user) return user.cartId;
  const header = req.headers.get('x-cart-id');
  if (header) return header;
  const url = new URL(req.url);
  return url.searchParams.get('cartId') || 'default';
}

export async function GET(req: NextRequest) {
  const cart = getCart(cartIdFrom(req));
  const total = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
  return NextResponse.json({ cart, total, count: cart.items.length });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const item = (body as Record<string, unknown>).item as Record<string, unknown> | undefined;
  if (!item || typeof item !== 'object') {
    return NextResponse.json({ error: 'item is required.' }, { status: 400 });
  }
  const cart = addToCart(cartIdFrom(req), {
    productId: String(item.productId || ''),
    offerId: String(item.offerId || item.productUrl || ''),
    platformId: String(item.platformId || ''),
    platformName: String(item.platformName || ''),
    productName: String(item.productName || ''),
    title: String(item.title || item.productName || ''),
    price: Number(item.price || 0),
    currency: String(item.currency || 'NGN'),
    condition: String(item.condition || 'unknown'),
    productUrl: String(item.productUrl || ''),
    image: String(item.image || ''),
    quantity: Math.max(1, Number(item.quantity || 1)),
  });
  const total = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
  return NextResponse.json({ cart, total }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const itemId = String((body as Record<string, unknown>).itemId || '');
  const quantity = Number((body as Record<string, unknown>).quantity || 1);
  if (!itemId) return NextResponse.json({ error: 'itemId is required.' }, { status: 400 });
  const cart = updateCartItem(cartIdFrom(req), itemId, quantity);
  return NextResponse.json({ cart });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const itemId = String((body as Record<string, unknown>).itemId || '');
  const quantity = Number((body as Record<string, unknown>).quantity || 1);
  if (!itemId) return NextResponse.json({ error: 'itemId is required.' }, { status: 400 });
  const cart = updateCartItem(cartIdFrom(req), itemId, quantity);
  return NextResponse.json({ cart });
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const itemId = url.searchParams.get('itemId') || '';
  if (url.searchParams.get('clear') === '1' || !itemId) {
    const cart = clearCart(cartIdFrom(req));
    return NextResponse.json({ cart });
  }
  const cart = removeCartItem(cartIdFrom(req), itemId);
  return NextResponse.json({ cart });
}
