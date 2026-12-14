import type React from 'react';
// Generado a partir de la web publicada (tools/html2jsx.py).
export function HomeDestacados({ cards }: { cards: React.ReactNode }) {
  return (
    <>
<section className="bg-gris-100" aria-labelledby="dest-h"><div className="container-p section"><div className="flex items-end justify-between gap-4"><div><p className="eyebrow">Selección</p><h2 id="dest-h" className="mt-2 text-3xl font-extrabold sm:text-4xl">Productos destacados</h2></div><a className="hidden text-sm font-bold text-naranja-700 hover:underline sm:block" href="/catalogo">Ver todo el catálogo →</a></div><div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{cards}</div><p className="mt-6 sm:hidden"><a className="inline-flex min-h-[44px] items-center text-sm font-bold text-naranja-700" href="/catalogo">Ver todo el catálogo →</a></p></div></section>
    </>
  );
}
