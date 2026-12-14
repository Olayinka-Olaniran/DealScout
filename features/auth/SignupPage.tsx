'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthHeader from '@/components/AuthHeader';

export function SignupPage() {
  const router = useRouter();
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    if (!name.trim() || !email.trim() || !password || !confirm) {
      setError('All fields are required.');
      setBusy(false);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setBusy(false);
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      setBusy(false);
      return;
    }

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not create your account. Please try again.');
        return;
      }
      if (data.user?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/account');
      }
      router.refresh();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AuthHeader />
      <main className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h1 className="text-2xl font-extrabold">Create your account</h1>
          <p className="text-sm text-gray-500 mt-1">Track prices, save deals to your cart, and list products.</p>

          <form onSubmit={onSubmit} className="space-y-4 mt-6">
            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-gray-700 mb-1">Your name</label>
              <input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Olayinka" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-gray-700 mb-1">Email address</label>
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
              <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>
            <div>
              <label htmlFor="confirm" className="block text-xs font-semibold text-gray-700 mb-1">Confirm password</label>
              <input id="confirm" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat your password" className="w-full px-3 py-2.5 rounded-lg border border-gray-300 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
            <button type="submit" disabled={busy || !name || !email || !password || !confirm} className="w-full px-4 py-2.5 bg-orange-500 text-white font-semibold rounded-lg hover:bg-orange-600 disabled:opacity-40">
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-sm text-gray-500 mt-5 text-center">
            Already have an account? <Link href="/login" className="text-orange-600 font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
