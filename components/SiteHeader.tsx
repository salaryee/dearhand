import Link from 'next/link';
import { Arrow, Wordmark } from '@/components/icons';

export function SiteHeader({ ctaHref = '/start', ctaLabel = '체험하기' }: { ctaHref?: string; ctaLabel?: string }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line/70 bg-bg/85 pl-4 pr-3 backdrop-blur-md">
      <Link href="/" aria-label="디어핸드 홈으로" className="flex items-center">
        <Wordmark />
      </Link>
      <Link
        href={ctaHref}
        className="inline-flex h-9 items-center gap-1 rounded-full bg-wine-soft px-3.5 text-[12.5px] font-semibold text-wine transition hover:bg-[#F1E1E3]"
      >
        {ctaLabel}
        <Arrow className="h-3.5 w-3.5" />
      </Link>
    </header>
  );
}
