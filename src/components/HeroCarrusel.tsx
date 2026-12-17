'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';

type Slide = { id: string; base: string; alt: string; href: string; cta: string };
const SLIDES: Slide[] = [
  { id: 'epp', base: '/banners/epp-trabajos-exigentes', alt: 'EPP para trabajos exigentes. Protección y seguridad para cada desafío.', href: '/catalogo?seccion=epp', cta: 'Cotiza tus EPP aquí' },
  { id: 'sanitarias', base: '/banners/soluciones-sanitarias', alt: 'Soluciones sanitarias para entornos seguros.', href: '/catalogo?seccion=sanitarias', cta: 'Cotiza soluciones sanitarias aquí' },
];
const INTERVALO = 6000;

/** Carrusel principal: rotación cada 6 s (se detiene al pasar el mouse, al enfocar y con "reducir movimiento"), flechas, indicadores y gesto táctil. */
export function HeroCarrusel() {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [reducido, setReducido] = useState(false);
  const x0 = useRef<number | null>(null);
  const ir = useCallback((n: number) => setI(((n % SLIDES.length) + SLIDES.length) % SLIDES.length), []);

  useEffect(() => { setReducido(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  useEffect(() => {
    if (pausa || reducido) return;
    const t = setInterval(() => { if (!document.hidden) setI((v) => (v + 1) % SLIDES.length); }, INTERVALO);
    return () => clearInterval(t);
  }, [pausa, reducido, i]);

  const soltar = (e: PointerEvent) => {
    if (x0.current === null) return;
    const dx = e.clientX - x0.current; x0.current = null;
    if (Math.abs(dx) > 40) ir(i + (dx < 0 ? 1 : -1));
  };

  return (
    <section aria-roledescription="carrusel" aria-label="Destacados de Prisma 360" className="oscuro relative bg-grafito text-white"
      onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)} onFocus={() => setPausa(true)} onBlur={() => setPausa(false)}>
      <div className="relative mx-auto max-w-[1920px] overflow-hidden touch-pan-y select-none"
        onPointerDown={(e) => { x0.current = e.clientX; }} onPointerUp={soltar} onPointerCancel={() => { x0.current = null; }}>
        <div className="flex transition-transform duration-700 ease-in-out motion-reduce:transition-none" style={{ transform: `translateX(-${i * 100}%)` }}>
          {SLIDES.map((s, n) => (
            <div key={s.id} className="relative w-full shrink-0" role="group" aria-roledescription="diapositiva" aria-label={`${n + 1} de ${SLIDES.length}`} aria-hidden={n !== i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${s.base}-1600.webp`} srcSet={`${s.base}-800.webp 800w, ${s.base}-1600.webp 1600w`} sizes="100vw" alt={s.alt} width={1600} height={667}
                loading={n === 0 ? 'eager' : 'lazy'} decoding="async" {...(n === 0 ? { fetchPriority: 'high' as const } : {})} draggable={false} className="block h-auto w-full" />
              {/* escritorio: el botón va sobre el banner, bajo el texto, sin tapar productos */}
              <Link href={s.href} tabIndex={n === i ? 0 : -1} className="btn-primary absolute bottom-[7%] left-[6.2%] hidden lg:inline-flex">{s.cta}</Link>
              {/* móvil y tablet: el botón va bajo la imagen para no tapar el texto del banner */}
              <div className="bg-grafito px-5 pb-5 pt-3 lg:hidden">
                <Link href={s.href} tabIndex={n === i ? 0 : -1} className="btn-primary w-full sm:w-auto">{s.cta}</Link>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => ir(i - 1)} aria-label="Banner anterior"
          className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white/75 transition hover:bg-black/70 hover:text-white focus-visible:opacity-100 lg:grid">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <button type="button" onClick={() => ir(i + 1)} aria-label="Banner siguiente"
          className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white/75 transition hover:bg-black/70 hover:text-white focus-visible:opacity-100 lg:grid">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </div>
      <div className="flex items-center justify-center gap-2 pb-3 pt-1">
        <button type="button" onClick={() => ir(i - 1)} aria-label="Banner anterior" className="grid h-9 w-9 place-items-center rounded-full text-white/70 hover:text-white lg:hidden">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <div className="flex gap-2" role="tablist" aria-label="Elegir banner">
          {SLIDES.map((s, n) => (
            <button key={s.id} type="button" role="tab" aria-selected={n === i} aria-label={`Banner ${n + 1}`} onClick={() => ir(n)}
              className="grid h-6 w-6 place-items-center"><span className={`block h-1.5 rounded-full transition-all ${n === i ? 'w-6 bg-naranja' : 'w-1.5 bg-white/40'}`} /></button>
          ))}
        </div>
        <button type="button" onClick={() => ir(i + 1)} aria-label="Banner siguiente" className="grid h-9 w-9 place-items-center rounded-full text-white/70 hover:text-white lg:hidden">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
      </div>
    </section>
  );
}
