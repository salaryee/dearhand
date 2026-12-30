import type { Metadata } from 'next';
import Link from 'next/link';
import { ExampleCards } from '@/components/v41/ExampleCards';
import { JoinCta } from '@/components/v41/JoinModal';
import { V41Icon } from '@/components/v41/icons';
import { SITE } from '@/lib/dearhand';

export const metadata: Metadata = {
  title: '얼굴 없이 손등과 손글씨로 먼저 만나는 직장인 소개팅',
  description:
    '같은 회사 메일이 숨겨지는 직장인 소개팅 · 디어핸드. 얼굴 대신 손등과 손글씨로 먼저 만나고, 2027년 1월 15일(금) 22:00 1기 오픈.',
  alternates: { canonical: '/match' },
  openGraph: {
    url: '/match',
    title: '디어핸드 — 얼굴 없이 손등과 손글씨로 먼저 만나는 직장인 소개팅',
    description: SITE.description,
  },
  // v4.1 workplace-matching landing is preserved as-is but kept out of search indexes.
  robots: { index: false, follow: false },
};

const TRUST = [
  { icon: 'mail', text: '같은 회사 메일(@domain.com) 자동 숨김' },
  { icon: 'eyeOff', text: '얼굴 끝까지 비공개' },
  { icon: 'bellOff', text: '넘겨도 알림 없음' },
] as const;

/**
 * v4.1 workplace-matching landing — preserved in full (was `/` on feat/v4-1-mvp).
 * `/` now belongs to the global warm-gallery hand duel; workplace matching lives here.
 */
export default function MatchLandingPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE.url}/#organization`,
        name: SITE.name,
        alternateName: SITE.englishName,
        url: SITE.url,
        email: SITE.email,
        description: SITE.description,
        slogan: SITE.tagline,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        name: `${SITE.name} ${SITE.englishName}`,
        url: SITE.url,
        inLanguage: 'ko-KR',
        publisher: { '@id': `${SITE.url}/#organization` },
        description: SITE.description,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="dh41 landing">
        <header className="ld-top">
          <span className="brand">
            dearhand<span className="brand-dot">.</span>
          </span>
          <span className="ld-flag">1기 오픈 · 2027.01.15</span>
        </header>

        <main className="ld-main">
          <h1 className="ld-hook">
            얼굴 없이 손등과 손글씨로
            <br />
            먼저 만나는,
          </h1>
          <p className="ld-sub">
            같은 회사 메일이 숨겨지는 <b>직장인 소개팅</b>
          </p>

          <ul className="ld-trust" aria-label="핵심 안심 기준">
            {TRUST.map((t) => (
              <li key={t.text}>
                <span className="tr-ic">
                  <V41Icon name={t.icon} size={14} />
                </span>
                {t.text}
              </li>
            ))}
          </ul>

          <ExampleCards />

          <div className="ld-cta">
            <JoinCta />
          </div>

          <Link href="/lounge" className="ld-more">
            1기 대기 라운지 보기
            <V41Icon name="arrowRight" size={15} />
          </Link>
        </main>

        <footer className="ld-foot">
          <Link href="/privacy">개인정보 처리 방침</Link>
          <span aria-hidden="true">·</span>
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <span aria-hidden="true">·</span>
          <span>© 2026 DearHand</span>
        </footer>
      </div>
    </>
  );
}
