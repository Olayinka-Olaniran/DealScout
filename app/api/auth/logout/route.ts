import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser, deleteSession, clearCookieOptions, SESSION_COOKIE } from '@/lib/auth';
import { deleteSession as deleteDbSession } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) deleteDbSession(token);

  const user = getSessionUser(req);
  if (user) deleteSession(user.id);

  const res = NextResponse.json({ success: true, user: null });
  res.cookies.set(SESSION_COOKIE, '', clearCookieOptions());
  return res;
}

export async function GET(req: NextRequest) {
  return POST(req);
}
