import { NextRequest, NextResponse } from 'next/server';
import { createUser, getUserByEmail, createSession } from '@/lib/db';
import { hashPassword, newSessionToken, roleForEmail, sessionCookieOptions, toSafeUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!name) return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
  if (!email.includes('@') || email.length < 5) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
  }
  if (getUserByEmail(email)) {
    return NextResponse.json({ error: 'An account with this email already exists. Please sign in.' }, { status: 409 });
  }

  const user = createUser({
    name,
    email,
    passwordHash: hashPassword(password),
    role: roleForEmail(email),
  });

  const token = newSessionToken();
  createSession(user.id, token, SESSION_TTL_MS);

  const res = NextResponse.json({ user: toSafeUser(user) }, { status: 201 });
  res.cookies.set('ds_session', token, sessionCookieOptions());
  return res;
}
