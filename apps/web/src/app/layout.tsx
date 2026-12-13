import type { Metadata } from 'next';
import { Geist_Mono, Literata, Open_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import { QueryProvider } from '@/lib/query-provider';
import { SessionProvider } from '@/lib/session';
import { PointerGlow } from '@/components/ui/PointerGlow';
import './globals.css';

// Open Sans for text, Literata (editorial serif) for headlines and big numbers.
const openSans = Open_Sans({ variable: '--font-open-sans', subsets: ['latin', 'latin-ext'] });
const literata = Literata({
  variable: '--font-literata',
  subsets: ['latin', 'latin-ext'],
  axes: ['opsz'],
});
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Redirect · Organizer',
  description: 'Live operations dashboard for festival organizers.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${openSans.variable} ${literata.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans text-ink">
        <PointerGlow />
        <QueryProvider>
          <SessionProvider>{children}</SessionProvider>
          <Toaster theme="dark" position="bottom-right" richColors closeButton />
        </QueryProvider>
      </body>
    </html>
  );
}
