import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { categoriaDe, imagenPrincipal, loadProducto, marcaLabel, raizDe, SITE, type Producto } from '@/lib/catalogo';
import { ProductCard } from '@/components/ProductCard';
import { AddToQuote } from '@/components/AddToQuote';

// Ficha DINÁMICA: se genera bajo demanda y se renueva cada 60 s. Un producto nuevo creado en el
// administrador tiene su ficha en el siguiente minuto, sin volver a publicar el sitio (no hay 404).
export const revalidate = 60;
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { producto, cat } = await loadProducto(params.slug);
  if (!producto) return { title: 'Producto no encontrado', robots: { index: false } };
  const marca = marcaLabel(producto.marca);
  return {
    title: producto.seo_titulo || producto.nombre,
    description: producto.seo_descripcion || `${producto.nombre}${marca ? ` · ${marca}` : ''}. Solicita tu cotización en Prisma 360.`,
    alternates: { canonical: `/catalogo/${producto.slug}` },
    openGraph: { images: imagenPrincipal(producto) ? [imagenPrincipal(producto)!.url] : undefined },
  };
}

function caracteristicas(p: Producto, catNombre: string): [string, string][] {
  const rows: [string, string][] = [];
  if (p.marca) rows.push(['Marca', marcaLabel(p.marca)]);
  rows.push(['Modelo', p.nombre.replace(/\s[–-]\s.*$/, '')]);
  if (p.sku) rows.push(['Código', p.sku]);
  if (catNombre) rows.push(['Tipo de producto', catNombre]);
  const esp = (p.especificaciones ?? {}) as Record<string, unknown>;
  Object.entries(esp).forEach(([k, v]) => {
    if (k === 'verificacion' || v === null || v === '' || typeof v === 'object') return; // "verificacion" es una nota interna
    rows.push([k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), String(v)]);
  });
  return rows;
}

export default async function Ficha({ params }: { params: { slug: string } }) {
  const { producto: p, cat } = await loadProducto(params.slug);
  if (!p) notFound();
  const c = categoriaDe(p, cat);
  const root = raizDe(c, cat);
  const img = imagenPrincipal(p);
  const rel = cat.productos.filter((x) => x.id !== p.id && raizDe(categoriaDe(x, cat), cat)?.id === root?.id).slice(0, 4);
  const fill = rel.length < 4 ? cat.productos.filter((x) => x.id !== p.id && !rel.includes(x)).slice(0, 4 - rel.length) : [];
  const relacionados = [...rel, ...fill];
  const rows = caracteristicas(p, c?.nombre ?? '');
  const marca = marcaLabel(p.marca);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Product', name: p.nombre, description: p.descripcion_corta || p.descripcion || undefined,
      brand: marca ? { '@type': 'Brand', name: marca } : undefined, image: img ? [img.url] : undefined, url: `${SITE}/catalogo/${p.slug}`, category: c?.nombre },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE }, { '@type': 'ListItem', position: 2, name: 'Catálogo', item: `${SITE}/catalogo` },
      { '@type': 'ListItem', position: 3, name: p.nombre, item: `${SITE}/catalogo/${p.slug}` }] },
  ];
  return (
    <div className="container-p section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="text-sm text-grafito/60" aria-label="Ruta de navegación">
        <ol className="flex flex-wrap gap-1">
          <li><Link className="hover:text-naranja-700" href="/catalogo">Catálogo</Link> /</li>
          {c && <li><Link className="hover:text-naranja-700" href={`/catalogo?categoria=${c.slug}`}>{c.nombre}</Link> /</li>}
          <li aria-current="page" className="text-grafito/80">{p.nombre}</li>
        </ol>
      </nav>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="space-y-3">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img.url} alt={img.alt || p.nombre} width={1000} height={1000} loading="eager" decoding="async" className="w-full rounded-xl bg-white p-4 ring-1 ring-grafito/5" />
          ) : (
            <div className="grid aspect-square w-full place-items-center rounded-xl bg-white p-4 text-center text-sm font-semibold text-grafito/50 ring-1 ring-grafito/5">Imagen próximamente</div>
          )}
        </div>
        <div>
          {c && <p className="eyebrow">{c.nombre}</p>}
          <h1 className="mt-2 text-3xl font-extrabold leading-tight">{p.nombre}</h1>
          {marca && <p className="mt-2 text-sm text-grafito/70">Marca: <Link className="font-semibold text-naranja-700 hover:underline" href={`/catalogo?marca=${encodeURIComponent(p.marca!)}`}>{marca}</Link></p>}
          {(p.descripcion_corta || p.descripcion) && <p className="mt-5 whitespace-pre-line leading-relaxed text-grafito/85">{p.descripcion || p.descripcion_corta}</p>}
          <section className="mt-6" aria-labelledby="car-h">
            <h2 id="car-h" className="font-display text-lg font-bold">Características</h2>
            <table className="mt-2 w-full text-sm">
              <caption className="sr-only">Características de {p.nombre}</caption>
              <tbody>{rows.map(([k, v]) => (
                <tr key={k} className="border-b border-grafito/10"><th scope="row" className="w-2/5 py-2 pr-4 text-left font-semibold">{k}</th><td>{v}</td></tr>
              ))}</tbody>
            </table>
          </section>
          <div className="mt-8 rounded-xl bg-gris-100 p-5">
            <h2 className="font-display font-bold">Solicita tu cotización</h2>
            <p className="mt-1 text-sm text-grafito/70">Indica la cantidad y agrégalo a tu lista. Puedes cotizar varios productos en una misma solicitud.</p>
            <div className="mt-4"><AddToQuote producto={p} conOpciones /></div>
          </div>
          <p className="mt-4 text-sm text-grafito/60">¿Dudas sobre este producto? <Link className="font-semibold text-naranja-700 hover:underline" href="/contacto">Escríbenos</Link>.</p>
        </div>
      </div>
      {relacionados.length > 0 && (
        <section className="mt-16" aria-labelledby="rel-h">
          <h2 id="rel-h" className="text-2xl font-extrabold">Productos relacionados</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{relacionados.map((x) => <ProductCard key={x.id} p={x} cat={cat} />)}</div>
        </section>
      )}
    </div>
  );
}
