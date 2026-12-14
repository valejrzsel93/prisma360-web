import type { Metadata } from 'next';
import { Marcas } from '@/components/generated/Marcas';

export const metadata: Metadata = {
  title: 'Marcas y líneas de productos',
  description: 'Marcas y líneas que comercializa Prisma 360: calzado de seguridad Climber, Proflex, Tempest y Norseg, y productos Titan Safety. Solicita tu cotización.',
  alternates: { canonical: '/marcas' },
};

export default function Page() {
  return <Marcas />;
}
