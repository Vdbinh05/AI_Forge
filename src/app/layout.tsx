import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AppShell } from '@/components/AppShell';

const beVietnamPro = localFont({
  src: [
    { path: './fonts/BeVietnamPro-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/BeVietnamPro-500.woff2', weight: '500', style: 'normal' },
    { path: './fonts/BeVietnamPro-600.woff2', weight: '600', style: 'normal' },
    { path: './fonts/BeVietnamPro-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-be-vietnam',
  display: 'swap',
  fallback: ['Segoe UI', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
});

const jetbrainsMono = localFont({
  src: [
    { path: './fonts/JetBrainsMono-400.woff2', weight: '400', style: 'normal' },
    { path: './fonts/JetBrainsMono-500.woff2', weight: '500', style: 'normal' },
    { path: './fonts/JetBrainsMono-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-jetbrains-mono',
  display: 'swap',
  fallback: ['Consolas', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

export const metadata: Metadata = {
  title: 'AI Forge — Xưởng học Python, Toán AI & Thị giác máy tính',
  description:
    'Sổ tay thực hành kỹ thuật và IDE local-first cho sinh viên CNTT chuyển từ C++ sang Python, AI Engineering và Data Analytics trên quỹ 420 phút/tuần.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
};

const FOUC_SCRIPT = `
try {
  var saved = localStorage.getItem('color-scheme');
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (saved === 'light' || saved === 'dark') {
    if (meta) meta.setAttribute('content', saved);
    document.documentElement.setAttribute('data-theme', saved);
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: FOUC_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
