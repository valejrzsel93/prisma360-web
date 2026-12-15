# Arquitectura

```
Navegador ──► Netlify (Next.js 14)
               ├─ Páginas públicas (Server Components, ISR 60 s)  ──lectura──► Supabase (RLS: solo productos activo=true, categorías activas…)
               ├─ /catalogo/[slug]  FICHA DINÁMICA (sin lista fija de slugs; si el producto no está en caché se consulta directo a la base)
               ├─ /api/solicitud    (servidor) ──service_role──► función crear_cotizacion(payload)  [SECURITY DEFINER, idempotente]
               └─ /admin/*          (cliente) ──sesión Supabase Auth──► tablas con RLS is_staff()/is_admin() + Storage bucket "media"
```

## Por qué ya no hay 404 en productos nuevos
La web original solo tenía fichas para los productos existentes cuando se publicó (lista de rutas congeladas). Ahora `/catalogo/[slug]`:
1. Lee el catálogo con caché de 60 s (`revalidate`).
2. Si el slug no está, consulta directamente la base (sin caché) antes de responder 404.
3. `dynamicParams = true` y no hay `generateStaticParams`: cualquier producto activo tiene ficha al instante.
Los listados y la portada se actualizan en ≤ 60 s (la primera visita tras vencer la caché revalida). **No hace falta volver a publicar el sitio** al agregar o editar productos desde el panel.

## Base de datos (Supabase, no se modificó el esquema)
`productos` (139), `categorias` (15: 6 raíces + 9 hijas), `variantes`, `empresas`, `contactos`, `cotizaciones`, `cotizacion_items`, `actividades`, `notificaciones`, `testimonios`, `articulos`, `blog_categorias`, `configuracion`, `admin_profiles`. Esquema completo: `respaldo/db/schema.sql`.
- `productos.activo = false` → oculto al público (lo garantiza RLS; 32 productos ocultos).
- Fichas: la tabla "Características" se deriva del nombre (calzado: tipo, modelo, público, puntera) igual que la web original.
- `src/data/frases-ocultas.json`: frases técnicas de la descripción que la web original NO mostraba (sin ficha autorizada). Se conservan ocultas; frases nuevas escritas en el panel sí se muestran.

## Panel de administración (`/admin`)
Login con Supabase Auth (correo + contraseña) y perfil activo en `admin_profiles` (roles: admin, comercial, editor).
Cotizaciones (estados, seguimiento, registro manual, exportar CSV) · Productos (crear/editar, visibilidad, fotos con conversión a 1000×1000 fondo blanco WebP, categoría, destacado) · Importar CSV (upsert por slug, no duplica) · Testimonios (requieren autorización + publicación) · Blog · Configuración.

## Diseño
Tokens recuperados del CSS publicado: colores `grafito #0d0d0d`, `naranja #ff7a00 (600 #e86f00, 700 #b34f00)`, `turquesa`, `violeta`, `gris-100 #f5f5f4`; tipografía Montserrat autoalojada (`public/fonts`); componentes `.btn-*`, `.card`, `.input`, `.eyebrow`, `.faceta`. Las secciones estáticas (inicio, nosotros, marcas, privacidad, términos, pie) se generaron desde el HTML publicado con `tools/html2jsx.py`.
