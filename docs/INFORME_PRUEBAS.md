# Informe de pruebas · reconstrucción Prisma 360

Entorno: build de producción (`next build` + `next start`) en un contenedor de pruebas, contra el Supabase real (solo lectura salvo las pruebas indicadas). La web publicada NO fue modificada.

## 1. Fidelidad con la web original (verificado)
| Prueba | Resultado |
|---|---|
| 95 fichas de producto: título, tabla de características, descripción, subtítulo (`pruebas/verificar-fichas.py`) | **95/95 idénticas** |
| 24 listados del catálogo: orden, tarjetas, categoría/marca/línea, buscador, paginación, conteos y facetas (`pruebas/verificar-catalogo.py`) | **24/24 idénticos** (comparados con los 12 productos nuevos ocultos para igualar el universo) |
| Comparación visual (capturas) en 12 páginas × escritorio (1280 px) y móvil (375 px) | 24/24 con el mismo alto; diferencia de píxeles media 0,41 %, máxima 1,74 % (la original muestra una insignia "Powered by Netlify") |

Capturas lado a lado: `docs/capturas/comparacion-*.jpg`.

## 2. Funcionalidades (verificado con navegador, `pruebas/funcional.js`: 23/23)
Buscador del encabezado · filtros por categoría y marca · paginación · botón "Solicitar cotización" en tarjetas y fichas (cantidad y talla) · contador del cotizador · lista en /cotizar · mensaje de error claro cuando el servidor no puede registrar · API rechaza datos inválidos, ignora robots (campo trampa) y exige aceptar la política · formulario de contacto · fichas de los productos nuevos responden 200 · producto inexistente responde 404 · `/admin` sin sesión redirige al login · credenciales falsas rechazadas · menú móvil · sin desbordamiento horizontal a 375 px · sin errores de JavaScript (salvo el aviso esperado por falta de clave de servidor).

## 3. Solución de los 404 (verificado)
Se creó un producto de prueba directamente en la base y su ficha respondió **200 de inmediato**, sin publicar; apareció en el catálogo al renovarse la caché (≤ 60 s). Luego se eliminó (la base volvió a 139 productos). También responden 200 las 12 fichas nuevas, que en la web original daban 404.

## 4. Registro de cotizaciones (verificado en la base)
Se ejecutó la función `crear_cotizacion` con un payload igual al que genera el sitio: guardó contacto, empresa, 2 productos con cantidad y talla, actividad y notificación, y un reenvío con la misma clave devolvió el mismo número (idempotente). Los registros de prueba se eliminaron (11 cotizaciones, 3 contactos, 5 empresas, como al inicio).

## 5. NO verificado (declarado)
- Envío real desde el navegador: requiere `SUPABASE_SERVICE_ROLE_KEY` en el servidor (no disponible aquí).
- Panel de administración con sesión iniciada: crear/editar productos, subir fotos, cambiar estados, CSV, testimonios, blog, configuración.
- Correos automáticos.
- Publicación en Netlify y conexión GitHub→Netlify.
- Lectura real en pantallas de teléfonos físicos (solo emulación a 375 px).
