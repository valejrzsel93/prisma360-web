import type { Metadata } from 'next';
import { LeadForm } from '@/components/LeadForm';

export const metadata: Metadata = {
  title: 'Contacto',
  description: 'Contacta al equipo comercial de Prisma 360 Soluciones. Consultas por productos, cotizaciones y atención a empresas e instituciones.',
  alternates: { canonical: '/contacto' },
};

export default function Contacto() {
  return (
    <>
<div className="container-p section"><p className="eyebrow">Contacto</p><h1 className="mt-2 text-4xl font-extrabold">Hablemos de lo que necesita tu empresa</h1><p className="mt-3 max-w-2xl text-grafito/70">Detrás de cada mensaje hay una persona de nuestro equipo comercial. Cuéntanos qué necesitas y te responderemos.</p><div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]"><section aria-labelledby="form-h"><h2 id="form-h" className="sr-only">Formulario de contacto</h2><LeadForm tipo="contacto" /></section><aside className="space-y-5"><div className="card p-6"><h2 className="font-display text-lg font-bold">¿Quieres cotizar productos?</h2><p className="mt-2 text-sm text-grafito/70">Arma tu lista desde el catálogo y envíanos todos los productos en una sola solicitud.</p><div className="mt-4 flex flex-wrap gap-3"><a className="btn-ghost !py-2" href="/catalogo">Ver catálogo</a><a className="btn-primary !py-2" href="/cotizar">Cotizar</a></div></div><div className="card p-6"><h2 className="font-display text-lg font-bold">Datos de contacto</h2><dl className="mt-3 space-y-3 text-sm"><div><dt className="font-semibold">Correo</dt><dd>prisma360spa@gmail.com</dd></div><div><dt className="font-semibold">WhatsApp</dt><dd>+56 9 6263 4806</dd></div></dl></div></aside></div></div>
    </>
  );
}
