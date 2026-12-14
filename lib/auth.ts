/**
 * DealScout auth: password hashing (scrypt), session cookies, roles.
 *
 * Standard flow: POST /api/auth/signup or /login sets an httpOnly
 * session cookie; /api/auth/me resolves the current user; logout
 * deletes the session and clears the cookie.
 *
 * Admin: a user whose email matches DEALSCOUT_ADMIN_EMAIL (default
 * admin@dealscout.local) is created with role "admin" — that is how
 * the site owner logs into /admin. The legacy x-admin-key header is
 * still honoured for scripts/automation.
 */

import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { getSession, getUserById, deleteSessionsForUser, type UserRecord } from './db';

export const SESSION_COOKIE = 'ds_session';
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days, seconds
const ADMIN_KEY = process.env.DEALSCOUT_ADMIN_KEY || 'dealscout-admin';
export const ADMIN_EMAIL = (
  process.env.DEALSCOUT_ADMIN_EMAIL || 'admin@dealscout.local'
).toLowerCase();

export type SafeUser = Omit<UserRecord, 'passwordHash'>;

export function toSafeUser(u: UserRecord): SafeUser {
  const { passwordHash, ...rest } = u;
  return rest;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export function newSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function sessionCookieOptions() {
  return { httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge: SESSION_MAX_AGE };
}

export function clearCookieOptions() {
  return { httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge: 0 };
}

export function getSessionUser(req: NextRequest): UserRecord | null {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = getSession(token);
  if (!session) return null;
  return getUserById(session.userId) || null;
}

export function isAdminRequest(req: NextRequest): boolean {
  if (req.headers.get('x-admin-key') === ADMIN_KEY) return true;
  const user = getSessionUser(req);
  return user?.role === 'admin';
}

export function roleForEmail(email: string): 'user' | 'admin' {
  return email.trim().toLowerCase() === ADMIN_EMAIL ? 'admin' : 'user';
}

export function deleteSession(userId: string): number {
  // Clear every session belonging to this user.
  return deleteSessionsForUser(userId);
}
