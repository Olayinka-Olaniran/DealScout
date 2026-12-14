import { NextRequest, NextResponse } from 'next/server';
import { getAlerts, createAlert, deleteAlert, getAlertsByUser } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const user = getSessionUser(req);
  if (user) {
    return NextResponse.json({ alerts: getAlertsByUser(user.id) });
  }
  // Guest email view (for the drawer history) — only when explicitly asked via ?email=
  const url = new URL(req.url);
  const email = (url.searchParams.get('email') || '').trim().toLowerCase();
  if (email && email.includes('@')) {
    const { getAlertsByEmail } = await import('@/lib/db');
    return NextResponse.json({ alerts: getAlertsByEmail(email) });
  }
  return NextResponse.json({ alerts: getAlerts() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = getSessionUser(req);
  const email = String((body as Record<string, unknown>).email || user?.email || '').trim().toLowerCase();
  const productId = String((body as Record<string, unknown>).productId || '');
  const productName = String((body as Record<string, unknown>).productName || '');
  if (!email.includes('@') || !productId) {
    return NextResponse.json({ error: 'A valid email and productId are required.' }, { status: 400 });
  }
  const alert = createAlert({
    productId,
    productName,
    email,
    currentBest: Number((body as Record<string, unknown>).currentBest || 0),
    userId: user?.id,
    platformName: (body as Record<string, unknown>).platformName ? String((body as Record<string, unknown>).platformName) : undefined,
    productUrl: (body as Record<string, unknown>).productUrl ? String((body as Record<string, unknown>).productUrl) : undefined,
    image: (body as Record<string, unknown>).image ? String((body as Record<string, unknown>).image) : undefined,
    condition: (body as Record<string, unknown>).condition ? String((body as Record<string, unknown>).condition) : undefined,
    currency: (body as Record<string, unknown>).currency ? String((body as Record<string, unknown>).currency) : undefined,
  });
  return NextResponse.json({ alert }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id') || '';
  if (!id) return NextResponse.json({ error: 'Alert id is required.' }, { status: 400 });
  return NextResponse.json({ deleted: deleteAlert(id) });
}
