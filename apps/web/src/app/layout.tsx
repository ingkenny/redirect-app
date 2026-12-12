import type { Metadata } from 'next';
import { Anton, Geist_Mono, Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import { QueryProvider } from '@/lib/query-provider';
import { SessionProvider } from '@/lib/session';
import './globals.css';

// Same pairing as the mobile app: Anton for display, Inter for body.
const anton = Anton({ variable: '--font-anton', weight: '400', subsets: ['latin'] });
const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Redirect · Organizer',
  description: 'Live operations dashboard for festival organizers.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-ink">
        <QueryProvider>
          <SessionProvider>{children}</SessionProvider>
          <Toaster theme="dark" position="bottom-right" richColors closeButton />
        </QueryProvider>
      </body>
    </html>
  );
}
