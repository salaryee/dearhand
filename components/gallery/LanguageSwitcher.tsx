'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LOCALES, type Locale } from '@/lib/gallery/i18n';
import { ChevronDown } from './icons';

/** Small top-right language switcher — sets the `dh_lang` cookie and re-renders the server tree. */
export function LanguageSwitcher({ locale, label, variant = 'dhw' }: { locale: Locale; label: string; variant?: 'dhw' }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const short = locale === 'zh-TW' ? '繁中' : locale.toUpperCase();

  const choose = (code: Locale) => {
    document.cookie = `dh_lang=${encodeURIComponent(code)}; path=/; max-age=31536000; samesite=lax`;
    setOpen(false);
    router.refresh();
  };

  return (
    <div className={`${variant}-langwrap`}>
      <button
        type="button"
        className={`${variant}-langbtn`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        {short}
        <ChevronDown />
      </button>
      {open && (
        <>
          <div className={`${variant}-langmask`} onClick={() => setOpen(false)} aria-hidden="true" />
          <ul className={`${variant}-langmenu`} role="listbox" aria-label={label}>
            {LOCALES.map((l) => (
              <li key={l.code} className={l.code === locale ? 'on' : ''}>
                <button
                  type="button"
                  role="option"
                  aria-selected={l.code === locale}
                  onClick={() => choose(l.code)}
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
