'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useCart } from '@/lib/cart';

const WA = 'https://wa.me/56962634806?text=Hola%2C%20me%20gustar%C3%ADa%20solicitar%20informaci%C3%B3n%20y%20cotizar%20productos%20de%20Prisma%20360';
const NAV = [
  { href: '/', label: 'Inicio' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/catalogo', label: 'Catálogo' },
  { href: '/marcas', label: 'Marcas' },
  { href: '/contacto', label: 'Contacto' },
];

function SearchBox({ id, small }: { id: string; small?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const go = (e: FormEvent) => { e.preventDefault(); router.push(q.trim() ? `/catalogo?q=${encodeURIComponent(q.trim())}` : '/catalogo'); };
  return (
    <form role="search" onSubmit={go} className="flex w-full items-center gap-2 rounded-lg bg-white ring-1 ring-grafito/25 focus-within:ring-2 focus-within:ring-naranja p-1 pl-3">
      <label htmlFor={id} className="sr-only">Buscar productos por nombre, marca o modelo</label>
      <input id={id} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="min-w-0 w-full bg-transparent text-grafito outline-none placeholder:text-grafito/65 text-sm" />
      <button className="btn bg-naranja !px-5 !py-2 text-grafito hover:brightness-95" type="submit">Buscar</button>
    </form>
  );
}

export function Header() {
  const path = usePathname();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));
  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="oscuro hidden bg-grafito text-[11px] text-white/75 lg:block">
        <div className="container-p flex h-8 items-center justify-between gap-4">
          <p>Equipos de protección personal para empresas e instituciones</p>
          <p className="flex items-center gap-6">
            <a href="mailto:prisma360spa@gmail.com" className="hover:text-naranja">prisma360spa@gmail.com</a>
            <a href={WA} target="_blank" rel="noopener noreferrer" className="font-semibold text-white hover:text-naranja">WhatsApp +56 9 6263 4806</a>
          </p>
        </div>
      </div>
      <div className="border-b border-grafito/10">
        <div className="container-p flex h-16 items-center gap-4">
          <Link aria-label="Prisma 360 Soluciones, inicio" className="flex min-h-[44px] shrink-0 items-center" href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo/prisma360.svg" alt="Prisma 360 Soluciones" width={203} height={28} className="block w-auto" style={{ height: 28 }} />
          </Link>
          <nav className="ml-8 hidden items-center gap-1 text-[13px] font-semibold lg:flex" aria-label="Principal">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined}
                className={`relative rounded-md px-3 py-2.5 transition hover:text-naranja-700 ${active(n.href) ? 'after:absolute after:inset-x-3 after:-bottom-[11px] after:h-[3px] after:bg-naranja' : ''}`}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto hidden w-48 shrink-0 xl:block"><SearchBox id="q-head" /></div>
          <Link className="btn-primary relative ml-auto shrink-0 whitespace-nowrap !px-4 !py-2.5 !text-xs lg:ml-3 xl:ml-0" href="/cotizar"
            aria-label={`Solicitar cotización, ${count} productos en tu lista`}>
            <span className="max-sm:hidden">Solicitar cotización</span><span className="sm:hidden">Cotizar</span>
            {count > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-grafito px-1 text-[10px] font-bold text-white">{count}</span>}
          </Link>
          <button className="grid h-11 w-11 place-items-center rounded-lg lg:hidden" aria-expanded={open} aria-controls="menu-movil"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(!open)}>
            <span className="space-y-1.5">
              <span className={`block h-0.5 w-6 bg-grafito transition ${open ? 'translate-y-2 rotate-45' : ''}`} />
              <span className={`block h-0.5 w-6 bg-grafito transition ${open ? 'opacity-0' : ''}`} />
              <span className={`block h-0.5 w-6 bg-grafito transition ${open ? '-translate-y-2 -rotate-45' : ''}`} />
            </span>
          </button>
        </div>
      </div>
      {open && (
        <div id="menu-movil" className="border-b border-grafito/10 bg-white lg:hidden">
          <div className="container-p space-y-4 py-4">
            <SearchBox id="q-mov" />
            <nav aria-label="Menú móvil" className="flex flex-col text-sm font-semibold">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={active(n.href) ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center border-b border-grafito/5 ${active(n.href) ? 'text-naranja-700' : ''}`}>{n.label}</Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
