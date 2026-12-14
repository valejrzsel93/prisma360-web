import type { Metadata } from 'next';
import { Privacidad } from '@/components/generated/Privacidad';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Prisma 360 Soluciones: equipos de protección personal para empresas y trabajadores. Calzado de seguridad, guantes y más. Solicita tu cotización.',
  alternates: { canonical: '/privacidad' },
};

export default function Page() {
  return <Privacidad />;
}
