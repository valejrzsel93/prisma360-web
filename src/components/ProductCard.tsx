import Link from 'next/link';
import { categoriaDe, imagenPrincipal, lineaDe, marcaLabel, type Catalogo, type Producto } from '@/lib/catalogo';
import { AddToQuote } from './AddToQuote';

export function ProductCard({ p, cat, priority = false }: { p: Producto; cat: Catalogo; priority?: boolean }) {
  const img = imagenPrincipal(p);
  const marca = marcaLabel(p.marca);
  const linea = lineaDe(p, cat);
  const badge = marca ? (linea && linea.toLowerCase() !== marca.toLowerCase() ? `${marca} · ${linea}` : marca) : '';
  const href = `/catalogo/${p.slug}`;
  return (
    <article className="card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-elevada">
      <Link className="relative block bg-gris-100" aria-label={p.nombre} tabIndex={-1} href={href}>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.url} alt={img.alt || p.nombre} width={1000} height={1000} loading={priority ? 'eager' : 'lazy'} decoding="async"
            className="aspect-[4/3] w-full object-contain p-5 mix-blend-multiply transition duration-300 group-hover:scale-[1.04]" />
        ) : (
          <div className="grid aspect-[4/3] w-full place-items-center p-5 text-center text-xs font-semibold text-grafito/50">Imagen próximamente</div>
        )}
        {badge && <span className="absolute left-3 top-3 rounded-md bg-grafito px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-white">{badge}</span>}
      </Link>
      <div className="h-[3px] w-0 bg-naranja transition-all duration-300 group-hover:w-full" aria-hidden="true" />
      <div className="flex flex-1 flex-col p-5">
        <p className="eyebrow !text-[10px] !tracking-[0.14em] !text-grafito/65">{categoriaDe(p, cat)?.nombre}</p>
        <h3 className="mt-1.5 text-[15px] font-bold leading-snug"><Link className="hover:text-naranja-700" href={href}>{p.nombre}</Link></h3>
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
          <AddToQuote producto={{ id: p.id, slug: p.slug, nombre: p.nombre, sku: p.sku }} />
          <Link className="inline-flex min-h-[44px] items-center text-sm font-bold text-naranja-700 hover:underline" href={href}>
            Ver detalle<span className="sr-only"> de {p.nombre}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
