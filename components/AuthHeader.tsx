import Link from 'next/link';

/**
 * Minimal chrome for auth pages (sign in / create account).
 * Deliberately NOT the full SiteHeader: no catalogue/live-search nav,
 * no cart or tracked-prices buttons. Just the brand and a way back.
 */
export default function AuthHeader() {
  return (
    <header className="bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-gray-900">
            Deal<span className="text-orange-500">Scout</span>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100 transition"
          >
            ← Back to catalogue
          </Link>
        </div>
      </div>
    </header>
  );
}
