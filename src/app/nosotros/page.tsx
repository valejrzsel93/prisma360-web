import type { Metadata } from 'next';
import { Nosotros } from '@/components/generated/Nosotros';

export const metadata: Metadata = {
  title: 'Nosotros: historia, misión, visión y valores',
  description: 'Prisma 360 Soluciones nació en 2018, impulsada por Ronnie Jerez. Conoce nuestra historia, misión, visión y valores.',
  alternates: { canonical: '/nosotros' },
};

export default function Page() {
  return <Nosotros />;
}
