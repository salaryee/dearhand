import type { Metadata, Viewport } from 'next';
import { SITE } from '@/lib/dearhand';
import './globals.css';
import './v41.css';

const title = `${SITE.name} — 얼굴 없이 손등과 손글씨로 먼저 만나는 직장인 소개팅`;
const description = SITE.description;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: title,
    template: `%s · ${SITE.name} ${SITE.englishName}`,
  },
  description,
  applicationName: SITE.englishName,
  generator: 'Next.js',
  keywords: [
    '디어핸드',
    'DearHand',
    '손등 소개팅',
    '손글씨 소개팅',
    '직장인 소개팅',
    '블라인드 소개팅',
    '회사 메일 숨김',
    '법인 인증 소개팅',
  ],
  authors: [{ name: SITE.englishName, url: SITE.url }],
  creator: SITE.englishName,
  publisher: SITE.englishName,
  category: 'lifestyle',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: '/',
    siteName: `${SITE.name} ${SITE.englishName}`,
    title,
    description,
    images: [
      {
        url: '/api/og',
        width: 1200,
        height: 630,
        alt: '디어핸드 — 얼굴 없이 손등과 손글씨로 먼저 만나는 직장인 소개팅',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/api/og'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div className="shell">{children}</div>
      </body>
    </html>
  );
}
