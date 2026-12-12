import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import { QueryProvider } from '@/lib/query-provider';
import { SessionProvider } from '@/lib/session';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Redirect · Organizer',
  description: 'Live operations dashboard for festival organizers.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-night font-sans text-ink">
        <QueryProvider>
          <SessionProvider>{children}</SessionProvider>
          <Toaster theme="dark" position="bottom-right" richColors closeButton />
        </QueryProvider>
      </body>
    </html>
  );
}
