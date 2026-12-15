'use client';
import { useEffect, useState, type MouseEvent } from 'react';

type Img = { url: string; alt?: string };

/** Galería con lupa: al pasar el mouse amplía (escritorio); al tocar/clic abre la imagen a pantalla completa (Esc para cerrar). */
export function ZoomImagen({ imagenes, nombre }: { imagenes: Img[]; nombre: string }) {
  const [i, setI] = useState(0);
  const [lupa, setLupa] = useState<{ x: number; y: number } | null>(null);
  const [abierta, setAbierta] = useState(false);
  const act = imagenes[i];
  useEffect(() => {
    if (!abierta) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierta(false); if (e.key === 'ArrowRight') setI((x) => (x + 1) % imagenes.length); if (e.key === 'ArrowLeft') setI((x) => (x - 1 + imagenes.length) % imagenes.length); };
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [abierta, imagenes.length]);
  if (!act) return <div className="grid aspect-square w-full place-items-center rounded-xl bg-white p-4 text-center text-sm font-semibold text-grafito/50 ring-1 ring-grafito/5">Imagen próximamente</div>;
  const mover = (e: MouseEvent<HTMLButtonElement>) => { const r = e.currentTarget.getBoundingClientRect(); setLupa({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); };
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => setAbierta(true)} onMouseMove={mover} onMouseLeave={() => setLupa(null)} aria-label={`Ampliar imagen de ${nombre}`}
        className="relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-white ring-1 ring-grafito/5 max-lg:cursor-pointer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={act.url} alt={act.alt || nombre} width={1000} height={1000} loading="eager" decoding="async" className="w-full p-4" />
        {lupa && <span aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-white bg-no-repeat lg:block" style={{ backgroundImage: `url(${act.url})`, backgroundSize: '220%', backgroundPosition: `${lupa.x}% ${lupa.y}%` }} />}
      </button>
      {imagenes.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto" aria-label="Imágenes del producto">
          {imagenes.map((m, n) => (
            <li key={m.url}><button type="button" onClick={() => setI(n)} aria-label={`Ver imagen ${n + 1}`} aria-current={n === i}
              className={`block h-16 w-16 overflow-hidden rounded-lg bg-white ring-2 ${n === i ? 'ring-naranja' : 'ring-grafito/10'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt="" className="h-full w-full object-contain p-1" loading="lazy" /></button></li>
          ))}
        </ul>
      )}
      {abierta && (
        <div role="dialog" aria-modal="true" aria-label={`Imagen ampliada de ${nombre}`} className="fixed inset-0 z-50 grid place-items-center bg-grafito/90 p-4" onClick={() => setAbierta(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={act.url} alt={act.alt || nombre} className="max-h-full max-w-full rounded-lg bg-white object-contain" onClick={(e) => e.stopPropagation()} />
          <button type="button" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white text-xl font-bold" aria-label="Cerrar" onClick={() => setAbierta(false)}>×</button>
        </div>
      )}
    </div>
  );
}
