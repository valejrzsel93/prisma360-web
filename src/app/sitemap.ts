import type { MetadataRoute } from 'next';
import { loadCatalogo, SITE } from '@/lib/catalogo';
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cat = await loadCatalogo();
  const fijas = ['', '/nosotros', '/catalogo', '/catalogo?seccion=epp', '/catalogo?seccion=sanitarias', '/marcas', '/contacto', '/cotizar', '/privacidad', '/terminos'];
  return [...fijas.map((p) => ({ url: SITE + p })), ...cat.productos.map((p) => ({ url: `${SITE}/catalogo/${p.slug}` }))];
}
