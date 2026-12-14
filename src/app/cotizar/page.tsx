import type { Metadata } from 'next';
import { LeadForm } from '@/components/LeadForm';

export const metadata: Metadata = {
  title: 'Solicitar cotización',
  description: 'Arma tu lista de productos y solicita una cotización a Prisma 360. Respondemos a empresas, instituciones y compradores corporativos.',
  alternates: { canonical: '/cotizar' },
};

export default function Cotizar() {
  return (
    <div className="container-p section">
      <h1 className="text-4xl font-extrabold">Solicitar cotización</h1>
      <p className="mt-2 mb-8 text-grafito/70">Revisa tu lista, completa tus datos y te responderemos a la brevedad.</p>
      <LeadForm tipo="cotizacion" />
    </div>
  );
}
