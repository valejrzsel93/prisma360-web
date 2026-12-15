import { categoriaDe, lineaDe, marcaLabel, type Catalogo, type Producto } from './catalogo';
import ocultas from '@/data/frases-ocultas.json';

const FRASES: Record<string, string[]> = ocultas;

/** Frases de la descripción que la web original NO muestra públicamente (datos técnicos sin ficha autorizada). */
export function descripcionPublica(p: Producto): string {
  const base = p.descripcion || p.descripcion_corta || '';
  const bloqueadas = new Set(FRASES[p.slug] ?? []);
  if (!bloqueadas.size) return base;
  return base.split(/(?<=[.!?])\s+/).filter((s) => s && !bloqueadas.has(s.trim())).join(' ');
}

const TIPO = /^(Bot[ií]n|Bota|Zapato|Zapatilla) de seguridad\s+/i;

/** Atributos derivados del nombre del calzado: tipo, modelo, público y tipo de puntera. */
export function parseCalzado(nombre: string, linea: string) {
  const m = nombre.match(TIPO);
  if (!m) return null;
  const tipo = nombre.slice(0, m[0].trim().length);
  let rest = nombre.slice(m[0].length);
  if (linea && rest.toLowerCase().startsWith(linea.toLowerCase() + ' ')) rest = rest.slice(linea.length + 1);
  const pub = rest.match(/\s+(para hombre y mujer|para mujer|para hombre|unisex)\b/i);
  let publico: string | undefined;
  let modelo = rest;
  if (pub) {
    modelo = rest.slice(0, pub.index);
    const v = pub[1].toLowerCase();
    publico = v === 'unisex' ? 'Unisex' : v === 'para mujer' ? 'Mujer' : v === 'para hombre' ? 'Hombre' : 'Hombre y mujer';
  } else {
    modelo = rest.replace(/\s+con puntera.*$/i, '');
  }
  const pt = nombre.match(/puntera (?:de )?(acero|composite)/i);
  return { tipo, modelo: modelo.trim(), publico, puntera: pt ? (pt[1].toLowerCase() === 'acero' ? 'Acero' : 'Composite') : undefined };
}

/** Filas de la tabla "Características" de la ficha (misma estructura que la web original). */
export function caracteristicas(p: Producto, cat: Catalogo): [string, string][] {
  const rows: [string, string][] = [];
  const marca = marcaLabel(p.marca);
  const catNombre = categoriaDe(p, cat)?.nombre ?? '';
  const cal = parseCalzado(p.nombre, p.marca === 'MACME' || p.marca === 'NORSEG' ? lineaDe(p, cat) : '');
  if (marca) rows.push(['Marca', marca]);
  if (cal) {
    if (p.marca === 'MACME' || p.marca === 'NORSEG') rows.push(['Línea', lineaDe(p, cat)]);
    rows.push(['Modelo', cal.modelo], ['Tipo de producto', cal.tipo]);
    if (cal.publico) rows.push(['Público', cal.publico]);
    if (cal.puntera) rows.push(['Tipo de puntera', cal.puntera]);
  } else if (!marca && catNombre) {
    // Producto sin marca: la web original muestra la línea (categoría) y el tipo de producto.
    rows.push(['Línea', lineaDe(p, cat)], ['Tipo de producto', catNombre]);
  } else {
    rows.push(['Modelo', p.nombre.replace(/\s+[–-]\s+[^–-]*$/, '')]);
    if (p.sku) rows.push(['Código', p.sku]);
    if (catNombre) rows.push(['Tipo de producto', catNombre]);
  }
  const esp = (p.especificaciones ?? {}) as Record<string, unknown>;
  Object.entries(esp).forEach(([k, v]) => {
    if (k === 'verificacion' || v === null || v === '' || typeof v === 'object') return; // "verificacion" es una nota interna del equipo
    rows.push([k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), String(v)]);
  });
  return rows;
}
