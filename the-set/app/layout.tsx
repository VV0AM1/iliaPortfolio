import type { Metadata, Viewport } from 'next';
import '@fontsource/shippori-mincho-b1/latin-800.css';
import '@fontsource/zen-kaku-gothic-new/latin-500.css';
import '@fontsource/zen-kaku-gothic-new/latin-700.css';
import './globals.css';

const title = 'Ilia Akimov, full stack developer', description = 'I build websites, front and back.';
export const metadata: Metadata = {
  metadataBase: new URL('https://iliaakimov.netlify.app'), title, description, alternates: { canonical: '/' },
  openGraph: { type: 'website', url: '/', siteName: 'Ilia Akimov', title, description, images: [{ url: '/share.jpg', width: 1200, height: 630, alt: 'Anime drawing of Ilia at a desk by the window at dusk' }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#1b2036', viewportFit: 'cover' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
