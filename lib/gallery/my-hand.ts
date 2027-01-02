/**
 * "내 손 자동 기억" — the most recent hand this device uploaded, kept in localStorage
 * (`dearhand_my_hand_code`). The home (`/`) reads it to swap the example hero for the
 * visitor's own live crown; a deleted / gone code is dropped from storage.
 *
 * `dh_own` (code → delete token) is written by `/upload` and only ever lives on this device.
 * Every helper is client-only and swallows storage errors (private mode → nothing remembered).
 */
export const MY_HAND_KEY = 'dearhand_my_hand_code';
export const OWN_HANDS_KEY = 'dh_own';

const CODE_RE = /^[a-z0-9_-]{2,40}$/i;

/** The remembered hand code for this device, or null. */
export function readMyHand(): string | null {
  try {
    const code = window.localStorage.getItem(MY_HAND_KEY);
    return code && CODE_RE.test(code) ? code : null;
  } catch {
    return null;
  }
}

/** Remember `code` as my hand (upload finished, or my own result card was opened on this device). */
export function rememberMyHand(code: string): void {
  try {
    if (code && CODE_RE.test(code)) {
      window.localStorage.setItem(MY_HAND_KEY, code);
      // Same mark the home boot script sets before paint: keeps the example hero hidden even on
      // client-side navigation to `/` (no example flash while the real crown is fetched).
      document.documentElement.setAttribute('data-dh-my', '1');
    }
  } catch {
    /* private mode — the card still works, it just is not remembered */
  }
}

/**
 * Drop the remembered hand. With `code`, only when the stored code is that same hand
 * (so visiting someone else's gone card never clears my own).
 */
export function forgetMyHand(code?: string | null): void {
  try {
    if (code && window.localStorage.getItem(MY_HAND_KEY) !== code) return;
    window.localStorage.removeItem(MY_HAND_KEY);
    document.documentElement.removeAttribute('data-dh-my');
  } catch {
    /* ignore */
  }
}

/** True when this device uploaded the hand (its delete token is in the local `dh_own` map). */
export function ownsHand(code: string): boolean {
  try {
    const raw = window.localStorage.getItem(OWN_HANDS_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string> | null;
    return Boolean(map && Object.prototype.hasOwnProperty.call(map, code));
  } catch {
    return false;
  }
}
