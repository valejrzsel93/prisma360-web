# Recuperación del proyecto Prisma 360 (14–15 dic 2026)

## Qué ocurrió
Al cambiar de computador se perdió el contenedor de la sesión donde se desarrolló y publicó el sitio. El código fuente original no estaba en GitHub y el sitio publicado en Netlify pertenece a una cuenta de Netlify a la que hoy no hay acceso. No se encontró ningún ZIP ni respaldo del código, y la web publicada no expone mapas de código (`.map`).

## Qué se recuperó
| Elemento | Estado | Origen |
|---|---|---|
| Base de datos (139 productos, 15 categorías, 6 artículos, cotizaciones, configuración, esquema y reglas RLS) | Intacta | Supabase (no se modificó el esquema) |
| 271 fotos del bucket `media` | Intactas y respaldadas | `respaldo/media/` |
| HTML de las 103 páginas publicadas, CSS, logos, favicon, imagen OG, fuente Montserrat | Recuperados | `respaldo/referencia-web-publicada/`, `public/` |
| Diseño (colores, tipografía, componentes) | Recuperado del CSS compilado | `tailwind.config.ts`, `src/app/globals.css` |
| Textos de páginas estáticas | Recuperados del HTML | `src/components/generated/` |
| Lógica del servidor (consultas, ordenamiento, filtros, tabla de características) | **Reconstruida** por ingeniería inversa y verificada contra las 95 fichas y 24 listados originales | `src/lib/` |
| Código fuente original | **No recuperable** | — |

## Qué se reconstruyó y quedó verificado
Ver `docs/INFORME_PRUEBAS.md`.

## Qué NO está recuperado / pendiente
1. **Acceso a la cuenta de Netlify** y a la URL `prisma360-soluciones.netlify.app` (ver `docs/PUBLICACION.md`, sección B).
2. **Clave `SUPABASE_SERVICE_ROLE_KEY`**: el cotizador la necesita en el servidor (la función `crear_cotizacion` no está abierta al público). Sin ella el formulario muestra un error. Debe cargarla la dueña de la cuenta en Netlify.
3. **Correos automáticos** (aviso de nueva cotización): la versión original los enviaba con un proveedor (Resend); no se recuperó esa integración. Las solicitudes quedan registradas con una notificación `pendiente` en la tabla `notificaciones`.
4. **Panel de administración**: reconstruido, pero **no probado con sesión iniciada** (no hay credenciales en esta sesión). Se verificó compilación, protección de rutas y rechazo de credenciales falsas.
5. **Menú móvil abierto**: la web original solo se pudo capturar con el menú cerrado; el diseño del menú desplegado es nuevo y sencillo.
6. **12 productos nuevos**: faltan sus fotos en el sitio. Las fotos ya están convertidas (1000×1000, fondo blanco) en `respaldo/fotos-nuevos-productos/`; se suben desde Admin → Productos → Editar → Subir fotos.
7. Contacto del encabezado/pie: fijo en el diseño (igual que el HTML publicado); `configuracion` se guarda pero no se lee.

## Cómo recuperarse de cero (resumen)
1. Clonar este repositorio. 2. Crear sitio en Netlify desde GitHub y cargar las 4 variables de entorno (`docs/PUBLICACION.md`). 3. La base y las fotos siguen en Supabase; si el proyecto Supabase se perdiera, restaurar con `respaldo/db/*.json` + `respaldo/db/schema.sql` y subir `respaldo/media/` al bucket público `media`.
