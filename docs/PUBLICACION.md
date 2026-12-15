# Publicación en Netlify

> No reemplaces la web actualmente publicada hasta aprobar la versión de prueba.

## A. Sitio de prueba (recomendado primero)
1. Crea/entra a tu cuenta en https://app.netlify.com (si ves la pantalla de registro, usa **Sign up with GitHub**).
2. **Add new site → Import an existing project → GitHub → `prisma360-web`**. Netlify detecta Next.js y usa `netlify.toml`.
3. En **Site configuration → Environment variables** agrega:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://fvhxeatxfdkqszzapypx.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = clave *publishable* (Supabase → Project Settings → API Keys)
   - `NEXT_PUBLIC_SITE_URL` = la URL del sitio de prueba
   - `SUPABASE_SERVICE_ROLE_KEY` = clave *service_role* (Supabase → Project Settings → API Keys). **Secreta.**
4. Deploy. Revisa la checklist de `docs/RECUPERACION.md`.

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
