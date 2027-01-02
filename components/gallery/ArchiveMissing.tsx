import Link from 'next/link';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ForgetGoneHand } from './MyHandSync';
import { Wordmark } from './icons';
import type { Dict } from '@/lib/gallery/i18n';
import type { Locale } from '@/lib/gallery/types';

/** Shared "no longer public" card for hidden / unknown / deleted archive codes. */
export function ArchiveMissing({ locale, t }: { locale: Locale; t: Dict }) {
  return (
    <div className="dhw dhw-result">
      <ForgetGoneHand />
      <header className="dhw-top">
        <Link href="/" aria-label={t.common.wordmark}>
          <Wordmark className="dhw-word" />
        </Link>
        <div className="dhw-top-right">
          <LanguageSwitcher locale={locale} label={t.common.langSwitch} />
        </div>
      </header>
      <div className="dhw-main dhw-notfound">
        <h2>{t.result.notFoundTitle}</h2>
        <p>{t.result.notFoundBody}</p>
        <Link href="/play" className="dhw-btn-blue" style={{ maxWidth: 250, marginTop: 10 }}>
          {t.result.notFoundCta}
        </Link>
      </div>
    </div>
  );
}
