# Prisma 360 Soluciones · sitio web

Sitio corporativo B2B (catálogo, cotizador, panel de administración) de **Prisma 360 SpA**.
Reconstruido el 14–15 de diciembre de 2026 a partir de la web publicada en https://prisma360-soluciones.netlify.app/ y de la base de datos existente de Supabase.

- **Framework:** Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Datos:** Supabase (proyecto `prisma360-web`, ref `fvhxeatxfdkqszzapypx`): base de datos, Auth del panel y almacenamiento de fotos (bucket público `media`)
- **Hosting previsto:** Netlify (`netlify.toml` incluido)

## Puesta en marcha local
```bash
npm install
cp .env.example .env.local   # completar NEXT_PUBLIC_SUPABASE_ANON_KEY (y SUPABASE_SERVICE_ROLE_KEY para el cotizador)
npm run dev                  # http://localhost:3000
```

## Variables de entorno
| Variable | Dónde | Para qué |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Netlify / `.env.local` | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Netlify / `.env.local` | Clave **publicable** (pública por diseño; las reglas RLS protegen los datos) |
| `NEXT_PUBLIC_SITE_URL` | Netlify | URL pública (SEO, sitemap) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Solo Netlify (secreta)** | Permite que `/api/solicitud` llame a `crear_cotizacion`. Nunca va en el repositorio |

Documentación: [`docs/RECUPERACION.md`](docs/RECUPERACION.md) · [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) · [`docs/PUBLICACION.md`](docs/PUBLICACION.md)

## Verificación
- `pruebas/verificar-fichas.py` compara las 95 fichas originales con la reconstrucción.
- `pruebas/verificar-catalogo.py` compara listados, filtros y conteos (usar `P360_TEST_HIDE=<slugs>` para ocultar los productos nuevos al comparar).
- `pruebas/comparar.js` captura y compara visualmente original vs. reconstrucción.
- `pruebas/funcional.js` pruebas de navegador (búsqueda, filtros, cotizador, admin protegido, móvil).
