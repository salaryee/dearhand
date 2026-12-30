/** Anonymous visitor id cookie helpers (no login — one random id per browser). */
import type { NextRequest, NextResponse } from 'next/server';
import { COOKIE_VID } from './config';

const VID_RE = /^[a-zA-Z0-9-]{8,64}$/;

export function isValidVid(v: string | undefined | null): v is string {
  return Boolean(v && VID_RE.test(v));
}

export function readVid(req: NextRequest): string | null {
  const v = req.cookies.get(COOKIE_VID)?.value;
  return isValidVid(v) ? v : null;
}

/** Read the visitor id, or mint one and attach the Set-Cookie to `res`. */
export function ensureVid(req: NextRequest, res: NextResponse): string {
  const existing = readVid(req);
  if (existing) return existing;
  const vid = crypto.randomUUID();
  const proto = req.headers.get('x-forwarded-proto') ?? new URL(req.url).protocol.replace(':', '');
  res.cookies.set(COOKIE_VID, vid, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    secure: proto === 'https',
  });
  return vid;
}

export function clientCountry(req: NextRequest): string | null {
  const c = req.headers.get('x-vercel-ip-country');
  return c && /^[A-Za-z]{2}$/.test(c) ? c.toUpperCase() : null;
}
