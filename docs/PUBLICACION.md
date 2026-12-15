# Publicación en Netlify

> No reemplaces la web actualmente publicada hasta aprobar la versión de prueba.

## A. Publicar en tu Netlify (conectado a GitHub)
1. Abre https://app.netlify.com/start/deploy?repository=https://github.com/valejrzsel93/prisma360-web#NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,NEXT_PUBLIC_SITE_URL,NOTIFY_TO,RESEND_API_KEY
2. Inicia sesión con GitHub, autoriza a Netlify y completa los campos:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://fvhxeatxfdkqszzapypx.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `sb_publishable_sRCwb2QRqNFE3XOufYEwzg_3IolUkPf` (clave pública)
   - `NEXT_PUBLIC_SITE_URL` = la URL que te asigne Netlify (se puede corregir luego)
   - `NOTIFY_TO` = `prisma360spa@gmail.com`
   - `RESEND_API_KEY` = tu clave de Resend (secreta; puede quedar vacía al inicio: las solicitudes se guardan igual y los avisos quedan pendientes)
3. *Save & Deploy*. Cada `git push` a `main` vuelve a publicar solo.

## B. Recuperar la URL original `prisma360-soluciones.netlify.app`
Esa URL pertenece al sitio actual (cuenta desconocida). Opciones:
1. Iniciar sesión en Netlify con otros correos/métodos (Google, GitHub) y buscar el sitio; revisar correos de `netlify.com`.
2. Soporte de Netlify (https://www.netlify.com/support/) con la URL del sitio.
3. Si el sitio actual se elimina o se libera su nombre, renombrar el sitio nuevo a `prisma360-soluciones` (Site configuration → Site name).
4. Alternativa estable: dominio propio (p. ej. `prisma360.cl`) apuntado al sitio nuevo.

## C. Auto-publicación
Con el repositorio conectado, cada `git push` a `main` publica automáticamente. Agregar productos desde el panel NO requiere publicar.

## D. Primer acceso al panel
`/admin` → inicia sesión con el usuario de Supabase Auth ya registrado en `admin_profiles` (1 perfil existente). Para crear otro: Supabase → Authentication → Add user; luego agregar su fila en `admin_profiles` (rol y `activo = true`).
