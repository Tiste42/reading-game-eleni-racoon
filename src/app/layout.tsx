import type { Metadata, Viewport } from 'next';
import BackgroundMusic from '@/components/BackgroundMusic';
import VersionWatcher from '@/components/VersionWatcher';
import FxCanvas from '@/components/fx/FxCanvas';
import './globals.css';

export const metadata: Metadata = {
  title: "Eleni's Sound Safari",
  description: 'A phonics reading adventure with Eleni the Raccoon',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#EC4899',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-[Nunito] bg-gradient-to-b from-pink-50 to-purple-50 min-h-screen overflow-x-hidden">
        <VersionWatcher />
        <BackgroundMusic />
        {children}
        <FxCanvas />
      </body>
    </html>
  );
}
