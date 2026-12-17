import { supabaseFresh, supabaseServer } from './supabase';

export type Imagen = { url: string; alt?: string; origen?: string; provisional?: boolean };
export type Categoria = {
  id: string; parent_id: string | null; nombre: string; slug: string; descripcion: string | null;
  orden: number; destacada: boolean; activa: boolean;
};
export type Producto = {
  id: string; categoria_id: string | null; nombre: string; slug: string; marca: string | null; sku: string | null;
  descripcion_corta: string | null; descripcion: string | null; especificaciones: Record<string, unknown> | null;
  imagenes: Imagen[] | null; ficha_tecnica_url: string | null; ficha_autorizada: boolean; destacado: boolean; seo_titulo: string | null; seo_descripcion: string | null;
};
export type Catalogo = { categorias: Categoria[]; productos: Producto[] };

const COLS = 'id,categoria_id,nombre,slug,marca,sku,descripcion_corta,descripcion,especificaciones,imagenes,ficha_tecnica_url,ficha_autorizada,destacado,seo_titulo,seo_descripcion';

/** Todos los productos visibles (activo = true, lo garantiza RLS) y las categorías activas. */
export async function loadCatalogo(): Promise<Catalogo> {
  const db = supabaseServer();
  const [c, p] = await Promise.all([
    db.from('categorias').select('id,parent_id,nombre,slug,descripcion,orden,destacada,activa').eq('activa', true).order('orden'),
    db.from('productos').select(COLS).eq('activo', true).order('nombre').limit(2000),
  ]);
  if (c.error) throw new Error('categorias: ' + c.error.message);
  if (p.error) throw new Error('productos: ' + p.error.message);
  const NUEVOS = (process.env.P360_TEST_HIDE || '').split(',');
  const productos = (p.data as Producto[]).filter((x) => !NUEVOS.includes(x.slug)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return { categorias: c.data as Categoria[], productos };
}

export async function loadProducto(slug: string): Promise<{ producto: Producto | null; cat: Catalogo }> {
  const cat = await loadCatalogo();
  let producto = cat.productos.find((x) => x.slug === slug) ?? null;
  if (!producto) {
    // Producto recién creado en el administrador: se busca directo en la base antes de responder 404.
    const { data } = await supabaseFresh().from('productos').select(COLS).eq('slug', slug).eq('activo', true).maybeSingle();
    if (data) { producto = data as Producto; cat.productos = [...cat.productos, producto]; }
  }
  return { producto, cat };
}

export const marcaLabel = (m: string | null) => (m ? m.replace(/([a-z])([A-Z])/g, '$1 $2') : '');

export function imagenPrincipal(p: Producto): Imagen | null {
  const i = (p.imagenes ?? []).find((x) => x && x.url);
  return i ?? null;
}

/** Línea comercial derivada de la marca y el nombre (Proflex, Climber, Tempest, Norseg, Titan Safety…). */
export function lineaDe(p: Producto, cat: Catalogo): string {
  const m = marcaLabel(p.marca);
  if (p.marca === 'MACME') {
    const hit = ['Proflex', 'Climber', 'Tempest'].find((l) => new RegExp(`\\b${l}\\b`, 'i').test(p.nombre));
    return hit ?? m;
  }
  if (p.marca === 'NORSEG') return 'Norseg';
  if (m) return m;
  return categoriaDe(p, cat)?.nombre ?? '';
}

export const categoriaDe = (p: Producto, cat: Catalogo) => cat.categorias.find((c) => c.id === p.categoria_id) ?? null;

export function raizDe(c: Categoria | null, cat: Catalogo): Categoria | null {
  let cur = c;
  while (cur?.parent_id) cur = cat.categorias.find((x) => x.id === cur!.parent_id) ?? null;
  return cur;
}

/** Slugs de una categoría y de todas sus subcategorías. */
export function familiaSlugs(slug: string, cat: Catalogo): Set<string> {
  const base = cat.categorias.find((c) => c.slug === slug);
  const out = new Set<string>();
  if (!base) return out;
  out.add(base.slug);
  cat.categorias.filter((c) => c.parent_id === base.id).forEach((c) => out.add(c.slug));
  return out;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export type Filtros = { q?: string; categoria?: string; marca?: string; linea?: string; seccion?: string; page?: number };

/**
 * Secciones comerciales de la portada. Agrupan categorías existentes (no duplican categorías ni productos):
 *  - sanitarias: categoría "Productos desechables" y los productos de limpieza/higiene listados abajo.
 *  - epp: todo lo demás (calzado, protección de manos, ropa de trabajo, seguridad vial, accesorios y soldadura).
 */
export const SECCIONES = {
  epp: { titulo: 'Elementos de Protección Personal (EPP)', corto: 'EPP' },
  sanitarias: { titulo: 'Soluciones sanitarias', corto: 'Soluciones sanitarias' },
} as const;
export type SeccionId = keyof typeof SECCIONES;
const SANITARIAS_RAICES = ['productos-desechables'];
const SANITARIAS_PRODUCTOS = ['atrapapolvo-fresh-clean-5l'];
export const esSeccion = (v?: string): v is SeccionId => v === 'epp' || v === 'sanitarias';
export function seccionDe(p: Producto, cat: Catalogo): SeccionId {
  if (SANITARIAS_PRODUCTOS.includes(p.slug)) return 'sanitarias';
  const raiz = raizDe(categoriaDe(p, cat), cat);
  return raiz && SANITARIAS_RAICES.includes(raiz.slug) ? 'sanitarias' : 'epp';
}
export const POR_PAGINA = 12;

/** Aplica los filtros; `excluir` omite uno de ellos (para calcular los conteos de cada faceta, como la web original). */
export function aplicar(cat: Catalogo, f: Pick<Filtros, 'q' | 'categoria' | 'marca' | 'linea' | 'seccion'>, excluir?: 'categoria' | 'marca' | 'linea'): Producto[] {
  let list = cat.productos;
  if (esSeccion(f.seccion)) list = list.filter((p) => seccionDe(p, cat) === f.seccion);
  if (f.categoria && excluir !== 'categoria') {
    const fam = familiaSlugs(f.categoria, cat);
    list = list.filter((p) => fam.has(categoriaDe(p, cat)?.slug ?? ''));
  }
  if (f.marca && excluir !== 'marca') list = list.filter((p) => p.marca === f.marca);
  if (f.linea && excluir !== 'linea') list = list.filter((p) => lineaDe(p, cat) === f.linea);
  if (f.q && f.q.trim()) {
    const terms = norm(f.q).split(/\s+/).filter(Boolean);
    list = list.filter((p) => {
      const hay = norm([p.nombre, p.marca, p.sku, lineaDe(p, cat)].filter(Boolean).join(' '));
      return terms.every((t) => hay.includes(t));
    });
  }
  return list;
}

export function filtrar(cat: Catalogo, f: Filtros) {
  const list = aplicar(cat, f);
  const total = list.length;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const page = Math.min(Math.max(1, f.page ?? 1), paginas);
  return { total, paginas, page, items: list.slice((page - 1) * POR_PAGINA, page * POR_PAGINA) };
}

export function contar<T>(items: T[], key: (x: T) => string): [string, number][] {
  const m = new Map<string, number>();
  items.forEach((i) => { const k = key(i); if (k) m.set(k, (m.get(k) ?? 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]); // empates: orden de aparición
}

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://prisma360-soluciones.netlify.app';
