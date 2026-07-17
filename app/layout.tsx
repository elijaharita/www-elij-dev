import '@root/global.css';
import '@root/animations.css';

import type { Metadata } from 'next';
import Script from 'next/script';

import styles from '@elements/shells/DefaultLayout.module.css';
import Providers from '@patterns/chrome/Providers';

export const metadata: Metadata = {
  icons: {
    icon: [
      {
        url: '/favicon-32x32.png',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        url: '/favicon-16x16.png',
        sizes: '16x16',
        type: 'image/png',
      },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="theme-light">
        <img className={styles.pixel} src="https://intdev-global.s3.us-west-2.amazonaws.com/template-app-icon.png" alt="" />
        <Providers>{children}</Providers>
        <Script src="https://api.internet.dev/analytics/v1.js" data-site-id="421784a7-2abf-4fff-a6b4-5bf6998f25d5" strategy="afterInteractive" />
      </body>
    </html>
  );
}
