import Link from 'next/link';
import { loadCatalogo, raizDe, categoriaDe, SITE, type Producto } from '@/lib/catalogo';
import { ProductCard } from '@/components/ProductCard';
import { HeroCarrusel } from '@/components/HeroCarrusel';
import { HomeHero } from '@/components/generated/HomeHero';
import { HomeCinta } from '@/components/generated/HomeCinta';
import { HomeCategorias } from '@/components/generated/HomeCategorias';
import { HomeDestacados } from '@/components/generated/HomeDestacados';
import { HomeAudiencias } from '@/components/generated/HomeAudiencias';
import { HomeMarcas } from '@/components/generated/HomeMarcas';
import { HomePasos } from '@/components/generated/HomePasos';
import { HomeDetras } from '@/components/generated/HomeDetras';
import { HomeMisionVision } from '@/components/generated/HomeMisionVision';
import { HomeValores } from '@/components/generated/HomeValores';
import { HomeConfianza } from '@/components/HomeConfianza';
import { HomeCierre } from '@/components/generated/HomeCierre';
import { imagenPrincipal } from '@/lib/catalogo';

export const revalidate = 60;

// Selección de la portada original; si el administrador marca productos como "destacado", esos tienen prioridad.
const HERO = ['bota-de-seguridad-climber-anton-con-thinsulate-600g', 'bota-de-seguridad-proflex-110-c-con-puntera-composite', 'bota-de-seguridad-blanca-pu-jobmaster-plus-s4'];
const DESTACADOS = [...HERO, 'zapato-de-seguridad-tempest-3020-na-con-puntera-de-acero'];

export default async function Home() {
  const cat = await loadCatalogo();
  const bySlug = new Map(cat.productos.map((p) => [p.slug, p]));
  const marcados = cat.productos.filter((p) => p.destacado);
  const dest: Producto[] = (marcados.length >= 4 ? marcados : DESTACADOS.map((s) => bySlug.get(s)).filter(Boolean) as Producto[]).slice(0, 4);
  const hero: Producto[] = dest.slice(0, 3);

  const cnt: Record<string, number> = {};
  cat.productos.forEach((p) => { const r = raizDe(categoriaDe(p, cat), cat); if (r) cnt[r.slug] = (cnt[r.slug] ?? 0) + 1; });

  const heroCards = hero.map((p, i) => {
    const img = imagenPrincipal(p);
    return (
      <Link key={p.id} href={`/catalogo/${p.slug}`}
        className={`group relative flex flex-col overflow-hidden rounded-lg bg-white ${i === 0 ? 'row-span-2 p-5' : 'p-4'} transition hover:-translate-y-1`}>
        {img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.url} alt={p.nombre} width={1000} height={1000} loading={i === 0 ? 'eager' : 'lazy'} decoding="async"
            className={`${i === 0 ? 'aspect-square' : 'aspect-[4/3]'} w-full object-contain transition duration-300 group-hover:scale-105`} />
        )}
        <p className={`${i === 0 ? 'mt-auto pt-3 text-sm' : 'mt-1 text-xs'} line-clamp-2 font-bold text-grafito`}>{p.nombre}</p>
        {i === 0 && <span className="absolute inset-x-0 bottom-0 h-1 bg-naranja" />}
      </Link>
    );
  });

  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: 'Prisma 360 Soluciones', url: SITE, logo: `${SITE}/og-prisma360.png`,
    foundingDate: '2018', founder: { '@type': 'Person', name: 'Ronnie Jerez' }, description: 'Soluciones en equipos de protección personal para empresas y trabajadores.' };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      <HeroCarrusel />
      <HomeHero cards={heroCards} />
      <HomeCinta />
      <HomeCategorias cnt={cnt} />
      <HomeDestacados cards={dest.map((p, i) => <ProductCard key={p.id} p={p} cat={cat} priority={i === 0} />)} />
      <HomeAudiencias />
      <HomeMarcas />
      <HomePasos />
      <HomeDetras />
      <HomeMisionVision />
      <HomeValores />
      <HomeConfianza productos={cat.productos.length} />
      <HomeCierre />
    </>
  );
}
