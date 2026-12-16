'use client';

/**
 * DealScout site header. Clean two-part layout: logo + short live
 * chip on the left, spaced nav actions on the right. There is NO
 * public admin link — the admin console is reached only from the
 * account page when signed in with an admin account.
 *
 * Cart / Alerts buttons dispatch `ds:open-cart` / `ds:open-alerts`
 * events unless the parent passes click handlers (the homepage does,
 * to open its drawers). Pages that don't control cart state get
 * self-fetched counts that refresh on `ds:cart-changed`.
 */

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { getGuestCartId, type HeaderUser } from './shared';
import { PLATFORMS } from '@/data/platforms';

interface SiteHeaderProps {
  cartCount?: number;
  alertsCount?: number;
  user?: HeaderUser | null;
  onCartClick?: () => void;
  onAlertsClick?: () => void;
}

export default function SiteHeader({ cartCount, alertsCount, user, onCartClick, onAlertsClick }: SiteHeaderProps) {
  const [selfUser, setSelfUser] = React.useState<HeaderUser | null>(null);
  const [selfCartCount, setSelfCartCount] = React.useState(0);
  const [selfAlertsCount, setSelfAlertsCount] = React.useState(0);

  // Resolve the signed-in user when the parent isn't controlling it.
  React.useEffect(() => {
    if (user !== undefined) return;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.user) setSelfUser(data.user); })
      .catch(() => { /* guest */ });
  }, [user]);

  const loadCartCount = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/cart?cartId=${encodeURIComponent(getGuestCartId())}`, { credentials: 'same-origin' });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data && typeof data.count === 'number') setSelfCartCount(data.count);
    } catch { /* ignore */ }
  }, []);

  const loadAlertsCount = React.useCallback(async () => {
    try {
      const raw = localStorage.getItem('dealscout-alerts');
      setSelfAlertsCount(raw ? (JSON.parse(raw) as unknown[]).length : 0);
    } catch { setSelfAlertsCount(0); }
  }, []);

  React.useEffect(() => {
    if (cartCount === undefined) void loadCartCount();
    if (alertsCount === undefined) void loadAlertsCount();
    const onChanged = () => { void loadCartCount(); void loadAlertsCount(); };
    window.addEventListener('ds:cart-changed', onChanged);
    window.addEventListener('ds:alerts-changed', onChanged);
    return () => {
      window.removeEventListener('ds:cart-changed', onChanged);
      window.removeEventListener('ds:alerts-changed', onChanged);
    };
  }, [cartCount, alertsCount, loadCartCount, loadAlertsCount]);

  const effectiveUser = user !== undefined ? user : selfUser;
  const effectiveCartCount = cartCount !== undefined ? cartCount : selfCartCount;
  const effectiveAlertsCount = alertsCount !== undefined ? alertsCount : selfAlertsCount;

  const openCart = () => {
    if (onCartClick) onCartClick();
    else window.dispatchEvent(new CustomEvent('ds:open-cart'));
  };
  const openAlerts = () => {
    if (onAlertsClick) onAlertsClick();
    else window.dispatchEvent(new CustomEvent('ds:open-alerts'));
  };

  const navLink = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      className={`px-3 py-2 rounded-lg text-sm font-medium transition ${active ? 'text-orange-600 bg-orange-50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
    >
      {label}
    </Link>
  );

  // Nav links whose "Live search" highlight tracks ?tab=live reactively.
  // useSearchParams needs a Suspense boundary, so this inner component is
  // always rendered inside one below (desktop + mobile slots).
  function HeaderNav() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const isLive = pathname === '/' && searchParams.get('tab') === 'live';
    const isCatalogue = pathname === '/';
    return (
      <>
        {navLink('/', 'Catalogue', isCatalogue && !isLive)}
        {navLink('/?tab=live', 'Live search', isLive)}
        {navLink('/sell', 'Sell on DealScout', pathname === '/sell')}
      </>
    );
  }

  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <span className="flex items-center gap-3 min-w-0">
            <Link href="/" className="text-2xl font-extrabold tracking-tight text-gray-900 shrink-0">
              Deal<span className="text-orange-500">Scout</span>
            </Link>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live prices · {PLATFORMS.length} stores
            </span>
          </span>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main">
            <Suspense fallback={null}>
              <HeaderNav />
            </Suspense>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              onClick={openAlerts}
              className="relative inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 px-2.5 sm:px-3 py-2 rounded-lg hover:bg-gray-100 transition"
              aria-label="My tracked prices"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              <span className="hidden sm:inline">Tracked</span>
              {effectiveAlertsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 bg-orange-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center">{effectiveAlertsCount}</span>
              )}
            </button>

            <button
              onClick={openCart}
              className="relative inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 px-2.5 sm:px-3 py-2 rounded-lg hover:bg-gray-100 transition"
              aria-label="My cart"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span className="hidden sm:inline">Cart</span>
              {effectiveCartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 bg-orange-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center">{effectiveCartCount}</span>
              )}
            </button>

            {effectiveUser ? (
              <Link
                href="/account"
                className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-lg hover:bg-gray-100 transition"
                aria-label="My account"
              >
                <span className="w-7 h-7 rounded-full bg-orange-500 text-white text-sm font-bold flex items-center justify-center">
                  {(effectiveUser.name || effectiveUser.email || '?').trim().charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline text-sm font-medium text-gray-700 max-w-[7rem] truncate">{effectiveUser.name}</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center px-3.5 py-2 rounded-lg bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition whitespace-nowrap"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        <nav className="md:hidden flex items-center gap-1 border-t border-gray-50 py-1.5 -mx-1 overflow-x-auto" aria-label="Main mobile">
          <Suspense fallback={null}>
            <HeaderNav />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
