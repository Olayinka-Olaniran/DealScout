import { NextRequest, NextResponse } from 'next/server';
import { liveSearch } from '@/lib/extract';
import { PLATFORMS, buildSearchUrl } from '@/data/platforms';
import { getProducts } from '@/lib/db';
import type { Product } from '@/data/products';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  if (!q) {
    return NextResponse.json({ error: 'Query parameter q is required, e.g. ?q=samsung+galaxy+a54' }, { status: 400 });
  }
  const platformsParam = url.searchParams.get('platforms') || '';
  const platformIds = platformsParam ? platformsParam.split(',').map((s) => s.trim()).filter(Boolean) : undefined;

  // 1) Catalogue hits (instant, persisted curated data)
  const catalogue = getProducts();
  const lower = q.toLowerCase();
  const catalogueHits: Product[] = catalogue.filter(
    (p) =>
      p.name.toLowerCase().includes(lower) ||
      p.description.toLowerCase().includes(lower) ||
      (p.brand || '').toLowerCase().includes(lower) ||
      p.tags.some((t) => t.toLowerCase().includes(lower)),
  );

  // 2) Live extraction across stores
  let live;
  try {
    live = await liveSearch(q, platformIds);
  } catch (err) {
    live = {
      query: q,
      searchedAt: new Date().toISOString(),
      offers: [],
      platformsSearched: (platformIds || PLATFORMS.map((p) => p.id)),
      platformsBlocked: PLATFORMS.filter((p) => !platformIds || platformIds.includes(p.id)).map((p) => ({
        platformId: p.id,
        platformName: p.name,
        reason: err instanceof Error ? err.message : 'Live search failed',
        searchUrl: buildSearchUrl(p.id, q),
      })),
      cached: false,
    };
  }

  return NextResponse.json({
    query: q,
    catalogue: catalogueHits,
    catalogueCount: catalogueHits.length,
    live,
  });
}
