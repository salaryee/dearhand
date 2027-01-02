'use client';

import { useEffect } from 'react';
import { forgetMyHand, ownsHand, rememberMyHand } from '@/lib/gallery/my-hand';

/**
 * `/h/[code]` — keeps "내 손" fresh while the visitor is on their own result card.
 * Only a hand this device uploaded (`dh_own` holds its delete token — written by `/upload`) is
 * remembered, so a shared link to someone else's card never replaces my hand.
 */
export function RememberOwnHand({ code }: { code: string }) {
  useEffect(() => {
    if (ownsHand(code)) rememberMyHand(code);
  }, [code]);
  return null;
}

/**
 * 404 card (hidden / unknown code) — if the URL points at exactly the hand this device
 * remembered, drop it so home falls back to the first-visit screen cleanly.
 */
export function ForgetGoneHand() {
  useEffect(() => {
    const m = window.location.pathname.match(/^\/h\/([^/]+)\/?$/);
    if (!m) return;
    try {
      forgetMyHand(decodeURIComponent(m[1]));
    } catch {
      /* malformed URL — nothing to forget */
    }
  }, []);
  return null;
}
