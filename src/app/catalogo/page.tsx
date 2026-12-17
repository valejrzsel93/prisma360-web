import type { Metadata } from 'next';
import Link from 'next/link';
import { aplicar, contar, esSeccion, filtrar, loadCatalogo, lineaDe, marcaLabel, categoriaDe, raizDe, SECCIONES, type Catalogo } from '@/lib/catalogo';
import { ProductCard } from '@/components/ProductCard';

export const revalidate = 60;
type SP = { q?: string; categoria?: string; marca?: string; linea?: string; seccion?: string; page?: string };
export function generateMetadata({ searchParams }: { searchParams: SP }): Metadata {
  if (esSeccion(searchParams.seccion)) {
    const s = SECCIONES[searchParams.seccion];
    return { title: s.titulo, description: `${s.titulo}: catálogo de productos de Prisma 360 para empresas e instituciones. Solicita tu cotización.`, alternates: { canonical: `/catalogo?seccion=${searchParams.seccion}` } };
  }
  return base;
}
const base: Metadata = {
  title: 'Catálogo de productos',
  description: 'Catálogo de productos. Equipos de protección personal para empresas: calzado de seguridad, guantes y más. Agrega productos y solicita tu cotización en Prisma 360.',
  alternates: { canonical: '/catalogo' },
};

const href = (sp: SP, patch: Partial<SP>) => {  // la sección se conserva siempre al navegar por filtros
  const m = { ...sp, ...patch } as Record<string, string | undefined>;
  const u = new URLSearchParams();
  Object.entries(m).forEach(([k, v]) => { if (v && !(k === 'page' && v === '1')) u.set(k, v); });
  const s = u.toString();
  return '/catalogo' + (s ? `?${s}` : '');
};

function Filtros({ sp, cat }: { sp: SP; cat: Catalogo }) {
  const sec: Partial<SP> = esSeccion(sp.seccion) ? { seccion: sp.seccion } : {};
  const roots = cat.categorias.filter((c) => !c.parent_id).sort((a, b) => a.orden - b.orden); // solo se listan las que tienen productos en la sección
  const cntRoot = new Map<string, number>();
  const hojas = new Set<string>();
  aplicar(cat, sp, 'categoria').forEach((p) => { const c = categoriaDe(p, cat); const r = raizDe(c, cat); if (r) cntRoot.set(r.slug, (cntRoot.get(r.slug) ?? 0) + 1); if (c) hojas.add(c.slug); });
  const activa = sp.categoria ? cat.categorias.find((c) => c.slug === sp.categoria) ?? null : null;
  const activeRoot = raizDe(activa, cat)?.slug;
  const marcas = contar(aplicar(cat, sp, 'marca'), (p) => p.marca ?? '');
  const lineas = contar(aplicar(cat, sp, 'linea'), (p) => lineaDe(p, cat));
  const Item = ({ to, on, label, n }: { to: string; on: boolean; label: string; n?: number }) => (
    <li><Link className={on ? 'font-bold text-naranja-700' : 'hover:text-naranja-700'} href={to}>{label}{n !== undefined && <> <span className="text-grafito/65">({n})</span></>}</Link></li>
  );
  return (
    <>
      <form className="space-y-3" role="search" action="/catalogo">
        <p className="label">Buscar por nombre, marca o modelo</p>
        {sec.seccion && <input type="hidden" name="seccion" value={sec.seccion} />}
        <input aria-label="Buscar por nombre, marca o modelo" className="input" name="q" defaultValue={sp.q ?? ''} />
        <button className="btn w-full bg-naranja text-grafito">Buscar</button>
      </form>
      <nav aria-label="Categorías"><p className="label">Categoría</p>
        <ul className="space-y-1 text-sm">
          <Item to={href(sec, {})} on={!sp.categoria} label="Todas" />
          {roots.filter((r) => cntRoot.get(r.slug)).map((r) => {
            const hijos = cat.categorias.filter((c) => c.parent_id === r.id && hojas.has(c.slug));
            return (
              <li key={r.id}>
                <Link className={activeRoot === r.slug ? 'font-bold text-naranja-700' : 'hover:text-naranja-700'} href={href(sec, { categoria: r.slug })}>{r.nombre} <span className="text-grafito/65">({cntRoot.get(r.slug)})</span></Link>
                {activeRoot === r.slug && hijos.length > 0 && (
                  <ul className="ml-3 mt-1 space-y-1 border-l pl-3">
                    {hijos.map((h) => <li key={h.id}><Link className={sp.categoria === h.slug ? 'font-bold text-naranja-700' : 'hover:text-naranja-700'} href={href(sec, { categoria: h.slug })}>{h.nombre}</Link></li>)}
                  </ul>
                )}
              </li>
            );
          })}
        </ul></nav>
      <nav aria-label="Marcas"><p className="label">Marca</p>
        <ul className="space-y-1 text-sm">
          <Item to={href(sec, {})} on={!sp.marca} label="Todas" />
          {marcas.map(([m, n]) => <Item key={m} to={href(sec, { marca: m })} on={sp.marca === m} label={marcaLabel(m)} n={n} />)}
        </ul></nav>
      {lineas.length > 1 && (
        <nav aria-label="Líneas"><p className="label">Línea</p>
          <ul className="space-y-1 text-sm">
            <Item to={href(sec, {})} on={!sp.linea} label="Todas" />
            {lineas.map(([l, n]) => <Item key={l} to={href(sec, { linea: l })} on={sp.linea === l} label={l} n={n} />)}
          </ul></nav>
      )}
    </>
  );
}

export default async function Catalogo({ searchParams }: { searchParams: SP }) {
  const cat = await loadCatalogo();
  const sp = searchParams;
  const r = filtrar(cat, { q: sp.q, categoria: sp.categoria, marca: sp.marca, linea: sp.linea, seccion: sp.seccion, page: Number(sp.page) || 1 });
  const filtrado = Boolean(sp.q || sp.categoria || sp.marca || sp.linea);
  const seccion = esSeccion(sp.seccion) ? sp.seccion : null;
  return (
    <div className="container-p section">
      <h1 className="text-4xl font-extrabold">{seccion ? SECCIONES[seccion].titulo : 'Catálogo de productos'}</h1>
      <p className="mt-2 text-grafito/70">Agrega los productos que necesitas y solicita una cotización. {r.total} {r.total === 1 ? 'producto' : 'productos'}.</p>
      {(filtrado) && <p className="mt-2 text-sm"><Link className="font-semibold text-naranja-700 hover:underline" href={href(seccion ? { seccion } : {}, {})}>Quitar filtros</Link></p>}
      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside aria-label="Filtros">
          <details className="card p-4 lg:hidden"><summary className="cursor-pointer font-semibold">Filtros y categorías</summary><div className="mt-4 space-y-6"><Filtros sp={sp} cat={cat} /></div></details>
          <div className="hidden space-y-6 lg:block"><Filtros sp={sp} cat={cat} /></div>
        </aside>
        <div>
          {r.items.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="font-bold">No encontramos productos con esos criterios.</p>
              <p className="mt-2 text-sm text-grafito/70">Prueba con otra palabra o <Link className="font-semibold text-naranja-700 underline" href={href(seccion ? { seccion } : {}, {})}>revisa todo el catálogo</Link>. También puedes <Link className="font-semibold text-naranja-700 underline" href="/contacto">escribirnos</Link>.</p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {r.items.map((p, i) => <ProductCard key={p.id} p={p} cat={cat} priority={i < 3} />)}
            </div>
          )}
          {r.paginas > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Paginación">
              {r.page > 1 && <Link className="btn-ghost" rel="prev" href={href(sp, { page: String(r.page - 1) })}>← Anterior</Link>}
              <span className="text-sm">Página {r.page} de {r.paginas}</span>
              {r.page < r.paginas && <Link className="btn-ghost" rel="next" href={href(sp, { page: String(r.page + 1) })}>Siguiente →</Link>}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
