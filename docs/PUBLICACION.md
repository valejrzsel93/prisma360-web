# Publicación en Netlify

> No reemplaces la web actualmente publicada hasta aprobar la versión de prueba.

## A. Sitio de prueba
1. Entra a https://app.netlify.com e inicia sesión con **GitHub** (así queda ligado a tu cuenta de GitHub).
2. **Add new site → Import an existing project → GitHub →** autoriza Netlify → elige `prisma360-web`. No cambies nada (usa `netlify.toml`) y pulsa *Deploy* (la primera vez fallará o saldrá sin datos: falta cargar las variables).
3. **Site configuration → Environment variables → Add a variable → Import from a .env file** y pega (completando los valores):
```
NEXT_PUBLIC_SUPABASE_URL=https://fvhxeatxfdkqszzapypx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<clave publishable de Supabase>
NEXT_PUBLIC_SITE_URL=https://TU-SITIO.netlify.app
SUPABASE_SERVICE_ROLE_KEY=<clave service_role de Supabase>   (secreta)
RESEND_API_KEY=<clave de Resend>                              (secreta)
NOTIFY_TO=prisma360spa@gmail.com
CRON_SECRET=<texto aleatorio largo>                           (secreta)
```
   Dónde están: Supabase → Project Settings → API Keys (`publishable` y `service_role`); Resend → API Keys → Create.
4. **Deploys → Trigger deploy → Deploy site.** Cuando termine, abre la URL y revisa `docs/INFORME_PRUEBAS.md`.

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
