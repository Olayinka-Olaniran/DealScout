import { NextRequest, NextResponse } from 'next/server';
import {
  getReviewListings,
  getReviewListingById,
  createReviewListing,
  updateReviewListing,
  deleteReviewListing,
  approveReviewListing,
} from '@/lib/db';
import { PLATFORMS } from '@/data/platforms';
import { getSessionUser, isAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CATEGORIES = [
  'Phones & Tablets',
  'Electronics',
  'Computing',
  'TV & Audio',
  'Home & Kitchen',
  'Fashion',
  'Beauty & Personal Care',
  'Health & Wellness',
];

function platformName(id: string): string {
  return PLATFORMS.find((p) => p.id === id)?.name || id;
}

function sanitizeOffer(raw: Record<string, unknown>) {
  const platformId = String(raw.platformId || 'jumia');
  return {
    platformId,
    platformName: String(raw.platformName || platformName(platformId)),
    currentPrice: Number(raw.currentPrice || 0),
    originalPrice: raw.originalPrice ? Number(raw.originalPrice) : undefined,
    productUrl: String(raw.productUrl || '').trim(),
    condition: String(raw.condition || 'new'),
    conditionNote: raw.conditionNote ? String(raw.conditionNote).trim() : undefined,
    rating: raw.rating ? Number(raw.rating) : undefined,
    sellerNote: raw.sellerNote ? String(raw.sellerNote).trim() : undefined,
    reviewQuality: String(raw.reviewQuality || 'medium'),
  };
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const status = url.searchParams.get('status') || '';
  const mine = url.searchParams.get('mine') === '1';
  const user = getSessionUser(req);
  const admin = isAdminRequest(req);

  if (admin) {
    let listings = getReviewListings();
    if (status) listings = listings.filter((l) => l.status === status);
    return NextResponse.json({ listings });
  }

  if (mine && user) {
    const listings = getReviewListings().filter(
      (l) => l.submitterUserId === user.id || l.submitterEmail.toLowerCase() === user.email.toLowerCase(),
    );
    return NextResponse.json({ listings });
  }

  // Guests see nothing here — submissions require an account or admin.
  return NextResponse.json({ listings: [] });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const user = getSessionUser(req);

  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim();
  const category = String(body.category || 'Electronics').trim();
  const brand = body.brand ? String(body.brand).trim() : undefined;
  const image = body.image ? String(body.image).trim() : undefined;
  const tags = Array.isArray(body.tags)
    ? (body.tags as string[]).map((t) => String(t).trim()).filter(Boolean)
    : String(body.tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  const offer = sanitizeOffer((body.offer as Record<string, unknown>) || {});

  const submitterEmail = String(body.submitterEmail || user?.email || '').trim().toLowerCase();
  const submitterName = String(body.submitterName || user?.name || '').trim() || undefined;

  if (!name) return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
  if (!offer.productUrl || !/^https?:\/\//i.test(offer.productUrl)) {
    return NextResponse.json({ error: 'A valid store product URL starting with http(s):// is required.' }, { status: 400 });
  }
  if (!offer.currentPrice || offer.currentPrice <= 0) {
    return NextResponse.json({ error: 'Please enter the price you saw on the store.' }, { status: 400 });
  }
  if (!submitterEmail.includes('@')) {
    return NextResponse.json({ error: 'Please provide the email you want attached to this listing.' }, { status: 400 });
  }
  if (!CATEGORIES.includes(category) && category !== 'Electronics') {
    // Allow free-form but normalise whitespace
  }

  const listing = createReviewListing({
    name,
    description,
    category: category || 'Electronics',
    brand,
    image,
    tags,
    offer,
    submitterEmail,
    submitterName,
    submitterUserId: user?.id,
  });

  return NextResponse.json({ listing }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin only.' }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || '');
  const action = String(body.action || ''); // approve | reject
  const note = body.note ? String(body.note) : undefined;

  if (!id) return NextResponse.json({ error: 'Listing id is required.' }, { status: 400 });

  if (action === 'approve') {
    const result = approveReviewListing(id, note);
    if (!result) return NextResponse.json({ error: 'Listing not found or already reviewed.' }, { status: 404 });
    return NextResponse.json({ listing: result.listing, product: result.product });
  }
  if (action === 'reject') {
    const updated = updateReviewListing(id, {
      status: 'rejected',
      reviewedAt: new Date().toISOString(),
      reviewNote: note || 'Rejected — please check the URL, price and condition and resubmit.',
    });
    if (!updated) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
    return NextResponse.json({ listing: updated });
  }

  // Generic patch (admin editing)
  const existing = getReviewListingById(id);
  if (!existing) return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
  const patch: Record<string, unknown> = {};
  if (typeof body.status === 'string') patch.status = body.status;
  if (typeof body.reviewNote === 'string') patch.reviewNote = body.reviewNote;
  const updated = updateReviewListing(id, patch as never);
  return NextResponse.json({ listing: updated });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Admin only.' }, { status: 401 });
  }
  const url = new URL(req.url);
  const id = url.searchParams.get('id') || '';
  if (!id) return NextResponse.json({ error: 'Listing id is required.' }, { status: 400 });
  return NextResponse.json({ deleted: deleteReviewListing(id) });
}
