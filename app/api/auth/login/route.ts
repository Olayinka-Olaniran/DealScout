import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, createSession } from '@/lib/db';
import { newSessionToken, sessionCookieOptions, toSafeUser, verifyPassword } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const user = getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = newSessionToken();
  createSession(user.id, token, SESSION_TTL_MS);
  const res = NextResponse.json({ user: toSafeUser(user) });
  res.cookies.set('ds_session', token, sessionCookieOptions());
  return res;
}
