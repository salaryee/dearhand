import type { Metadata, Viewport } from 'next';
import { getServerLocale } from '@/lib/gallery/server-locale';
import './globals.css';
import './v41.css';
import './warm.css';
import './home.css';
import './league.css';

const title = 'DearHand — Which hand speaks to you?';
const description =
  'Two hand backs, one tap. Vote blind, then see whose hand it is — country, age, what their hands mostly do, and a warm one-line note. Free, no sign-up.';

export const metadata: Metadata = {
  metadataBase: new URL('https://dearhand.com'),
  title: {
    default: title,
    template: '%s · DearHand',
  },
  description,
  applicationName: 'DearHand',
  generator: 'Next.js',
  keywords: [
    'DearHand',
    'hand gallery',
    'hand back photos',
    'vote hands',
    'blind hand battle',
    'hand rank',
    'warm gallery',
  ],
  authors: [{ name: 'DearHand', url: 'https://dearhand.com' }],
  creator: 'DearHand',
  publisher: 'DearHand',
  category: 'lifestyle',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'DearHand',
    title,
    description,
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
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
  const locale = getServerLocale();
  return (
    <html lang={locale}>
      <body>
        <div className="shell">{children}</div>
      </body>
    </html>
  );
}
