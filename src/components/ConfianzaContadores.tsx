'use client';
import { useEffect, useRef, useState } from 'react';

const DURACION = 1500; // ms

/**
 * Número con conteo ascendente al entrar en pantalla.
 * El HTML del servidor ya trae el valor final, así que NUNCA se queda en cero: sin JavaScript, sin IntersectionObserver
 * o con "reducir movimiento" se muestra el valor real; la animación solo corre cuando el usuario llega a la sección,
 * y al terminar (o ante cualquier fallo) se fija el valor exacto.
 */
function Contador({ valor, sufijo = '' }: { valor: number; sufijo?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [mostrado, setMostrado] = useState(valor);
  useEffect(() => { setMostrado(valor); }, [valor]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, seguro = 0, hecho = false;
    const fin = () => { hecho = true; cancelAnimationFrame(raf); clearTimeout(seguro); setMostrado(valor); };
    const io = new IntersectionObserver((es) => {
      if (hecho || !es.some((e) => e.isIntersecting)) return;
      io.disconnect(); hecho = true;
      const t0 = performance.now();
      seguro = window.setTimeout(fin, DURACION + 1000); // respaldo: pase lo que pase termina en el valor real
      const paso = (t: number) => {
        const k = Math.min(1, (t - t0) / DURACION), suave = 1 - Math.pow(1 - k, 3); // ease-out cúbica
        setMostrado(Math.round(valor * suave));
        if (k < 1) raf = requestAnimationFrame(paso); else fin();
      };
      raf = requestAnimationFrame(paso);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(seguro); };
  }, [valor]);
  return (
    <p ref={ref} className="mt-4 font-display text-5xl font-extrabold tabular-nums">
      <span aria-hidden="true">{mostrado.toLocaleString('es-CL')}{sufijo}</span>
      <span className="sr-only">{valor.toLocaleString('es-CL')}{sufijo}</span>
    </p>
  );
}

const ICONO = { viewBox: '0 0 24 24', className: 'h-7 w-7', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export function ConfianzaContadores({ productos, anios }: { productos: number; anios: number }) {
  const items = [
    { n: productos, suf: '', texto: 'Productos activos en nuestro catálogo', icono: <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9l8-4.5M12 12v9M12 12L4 7.5" /> },
    { n: 10, suf: '+', texto: 'Empresas que confían en nosotros', icono: <path d="M3 21h18M6 21V7l6-3 6 3v14M10 9h.01M14 9h.01M10 13h.01M14 13h.01M10 17h4" /> },
    { n: anios, suf: '+', texto: 'Años de trayectoria, desde 2018', icono: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v5l3 2" /> },
  ];
  return (
    <div className="mx-auto mt-12 grid max-w-4xl grid-cols-1 justify-items-center gap-10 sm:grid-cols-3">
      {items.map((it) => (
        <div key={it.texto} className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-lg bg-white/10 text-naranja"><svg {...ICONO}>{it.icono}</svg></span>
          <Contador valor={it.n} sufijo={it.suf} />
          <p className="mt-2 text-sm text-white/75">{it.texto}</p>
        </div>
      ))}
    </div>
  );
}
