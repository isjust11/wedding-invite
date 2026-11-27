import type { Metadata } from 'next';
import './globals.css';

/** Generic host defaults — per-invite title/OG come from generateMetadata on /invite and /template. */
export const metadata: Metadata = {
  title: {
    default: 'EventLab',
    template: '%s · EventLab',
  },
  description: 'Thiệp mời trực tuyến',
  openGraph: {
    type: 'website',
    siteName: 'EventLab',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="antialiased">{children}</body>
    </html>
  );
}
