'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { StaffGate, useStaff } from '@/lib/admin';
import { supabaseBrowser } from '@/lib/supabase';

const NAV = [
  ['/admin/cotizaciones', 'Cotizaciones'], ['/admin/clientes', 'Clientes'], ['/admin/productos', 'Productos'], ['/admin/importar', 'Importar CSV'],
  ['/admin/testimonios', 'Testimonios'], ['/admin/blog', 'Blog'], ['/admin/configuracion', 'Configuración'],
] as const;

function Barra() {
  const { perfil } = useStaff();
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="border-b border-grafito/10 bg-gris-100">
      <div className="container-p flex flex-wrap items-center gap-x-6 gap-y-1 py-2 text-sm">
        <strong className="font-display">Panel</strong>
        <nav aria-label="Administración" className="flex flex-wrap gap-1">
          {NAV.map(([h, l]) => <Link key={h} href={h} className={`rounded-md px-3 py-2 font-semibold hover:text-naranja-700 ${path.startsWith(h) ? 'bg-white text-naranja-700 ring-1 ring-grafito/10' : ''}`}>{l}</Link>)}
        </nav>
        <span className="ml-auto text-grafito/70">{perfil.nombre} · {perfil.rol}</span>
        <button className="font-semibold text-naranja-700 hover:underline" onClick={async () => { await supabaseBrowser().auth.signOut(); router.replace('/admin/login'); }}>Cerrar sesión</button>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (path === '/admin/login') return <>{children}</>;
  return <StaffGate><Barra /><div className="container-p py-8">{children}</div></StaffGate>;
}
