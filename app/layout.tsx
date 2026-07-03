import '@root/global.css';
import '@root/animations.css';

import type { Metadata } from 'next';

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
      </body>
    </html>
  );
}
