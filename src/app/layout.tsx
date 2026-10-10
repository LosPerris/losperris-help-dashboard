import type { Metadata } from 'next';
import { Outfit, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  variable: '--font-display',
  subsets: ['latin'],
});

const jetbrains = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'LosPerris Help — Dashboard',
  description: 'Panel de configuración del bot LosPerris Help',
  applicationName: 'LosPerris Help',
  icons: {
    icon: [
      { url: '/LosPerris-minimal.svg', type: 'image/svg+xml' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/LosPerris-minimal.svg',
    apple: '/icon.png',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${outfit.variable} ${jetbrains.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
