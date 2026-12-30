/**
 * Server-side HTTP reads from page functions to the Route Handler (API) functions.
 *
 * Why: with the file-backed mock store on serverless (Vercel), the page function and the API
 * function each keep their own copy of the mock DB in /tmp, so votes and freshly uploaded hands
 * written by the API routes are invisible to a page reading the store directly. The API route
 * handlers are the single writer, so in mock mode pages read visitor-specific state through the
 * same HTTP endpoints the browser uses. Supabase mode shares one database and reads it directly.
 */
import { headers } from 'next/headers';
import { COOKIE_VID, GALLERY } from './config';

/** Absolute origin of the current deployment (falls back to the public site URL). */
function internalBaseUrl(): string {
  const h = headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  if (host) {
    const proto = h.get('x-forwarded-proto') || (/^(localhost|127\.)/.test(host) ? 'http' : 'https');
    // Local `next start` binds localhost — the sandbox cannot always resolve that name.
    const reachable = host.replace(/^localhost(?=[:/]|$)/, '127.0.0.1');
    return `${proto}://${reachable}`;
  }
  return GALLERY.siteUrl;
}

/** GET an internal API route as JSON, forwarding only the anonymous visitor id cookie. */
export async function fetchInternalJson<T>(path: string, vid: string | null): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const res = await fetch(`${internalBaseUrl()}${path}`, {
      cache: 'no-store',
      signal: ctrl.signal,
      headers: vid ? { cookie: `${COOKIE_VID}=${vid}` } : undefined,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
