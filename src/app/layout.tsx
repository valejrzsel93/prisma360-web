import type { Metadata, Viewport } from 'next';
import './fonts.css';
import './globals.css';
import { CartProvider } from '@/lib/cart';
import { Header } from '@/components/Header';
import { Footer } from '@/components/generated/Footer';
import { WhatsAppFlotante } from '@/components/generated/WhatsAppFlotante';
import { SITE } from '@/lib/catalogo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Prisma 360 Soluciones | Equipos de protección personal para empresas', template: '%s | Prisma 360' },
  description: 'Prisma 360 Soluciones: equipos de protección personal para empresas y trabajadores. Calzado de seguridad, guantes y más. Solicita tu cotización.',
  openGraph: { siteName: 'Prisma 360 Soluciones', locale: 'es_CL', type: 'website', images: [{ url: '/og-prisma360.png', width: 1200, height: 630 }] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0d0d0d' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body className="font-sans">
        <CartProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Saltar al contenido</a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <WhatsAppFlotante />
        </CartProvider>
      </body>
    </html>
  );
}
