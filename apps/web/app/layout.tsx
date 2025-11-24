import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Inter } from 'next/font/google';
import './globals.css';
import theme from './ui/theme.module.css';
import { Sidebar } from './ui/sidebar';
import { Shell } from './ui/shell';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Automatic Posting | Dashboard',
  description: 'Dark neon glass dashboard prototype in Next.js App Router.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} ${theme.theme}`}>
        <div className={theme.glow} />
        <div className={theme.grid} />
        <div className={theme.appShell}>
          <Sidebar />
          <div className={theme.mainArea}>
            <Shell>{children}</Shell>
          </div>
        </div>
      </body>
    </html>
  );
}
