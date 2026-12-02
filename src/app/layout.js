import './globals.css';
import PreviewBanner from '@/components/PreviewBanner';
import { SKRIP_TEMA } from '@/components/Tema';

export const metadata = {
  title: 'Jurnal Pembina Pramuka',
  description: 'Ceklok pembina, presensi siswa per rombel, jurnal, rekap, dan materi.',
  manifest: '/manifest.json',
  icons: { icon: '/ikon-putih-192.png', apple: '/ikon-putih-192.png' },
};
export const viewport = { themeColor: '#4e2e14', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKRIP_TEMA }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" />
      </head>
      <body>
        <PreviewBanner />
        {children}
      </body>
    </html>
  );
}
