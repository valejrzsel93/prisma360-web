import type { Metadata } from 'next';
import { Terminos } from '@/components/generated/Terminos';

export const metadata: Metadata = {
  title: 'Condiciones de uso',
  description: 'Prisma 360 Soluciones: equipos de protección personal para empresas y trabajadores. Calzado de seguridad, guantes y más. Solicita tu cotización.',
  alternates: { canonical: '/terminos' },
};

export default function Page() {
  return <Terminos />;
}
