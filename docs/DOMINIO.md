# Conectar un dominio .cl (HTTPS y seguridad)

El sitio ya está preparado: HTTPS obligatorio (Netlify emite y renueva el certificado Let's Encrypt gratis), cabeceras HSTS, CSP, Permissions-Policy y COOP (ver `next.config.js`), `robots.txt` que bloquea `/admin`, sitemap y URLs canónicas basadas en `NEXT_PUBLIC_SITE_URL`.

## Pasos (cuando tengas el dominio, p. ej. `prisma360.cl`)
1. **Comprar/registrar** el dominio en NIC Chile (nic.cl) o en un registrador.
2. **Netlify → Domain management → Add a domain** → escribe `prisma360.cl` → *Verify* → *Add domain*. Netlify agrega también `www.prisma360.cl`.
3. Elige **una** forma de apuntar el DNS (Netlify te muestra los valores exactos en esa pantalla):
   - **A. Netlify DNS (la más simple):** en Netlify elige *Set up Netlify DNS* y en NIC Chile cambia los *servidores de nombres* por los 4 que te indique Netlify. Netlify gestiona todo lo demás.
   - **B. Registros en tu DNS actual:** `A` para `prisma360.cl` → IP del balanceador que indica Netlify (hoy `75.2.60.5`; confirma en la pantalla) y `CNAME` para `www` → `TU-SITIO.netlify.app`.
4. Espera la propagación (minutos a 24 h). En **Domain management → HTTPS** pulsa *Verify DNS configuration* y luego *Provision certificate*; activa **Force HTTPS**.
5. Marca `prisma360.cl` como **Primary domain** (el otro redirige automáticamente).
6. Cambia la variable `NEXT_PUBLIC_SITE_URL` a `https://prisma360.cl` y vuelve a desplegar (Deploys → Trigger deploy).
7. **Correos desde tu dominio (opcional, recomendado):** en Resend → Domains → agrega `prisma360.cl`, copia los registros DNS (SPF/DKIM) en tu DNS y, al verificar, define `NOTIFY_FROM` = `Prisma 360 <avisos@prisma360.cl>`.

## Seguridad: lista de verificación
- Activa **2FA** en Netlify, GitHub, Supabase y Resend.
- Supabase → Authentication → URL Configuration: *Site URL* = `https://prisma360.cl`.
- No publiques nunca `SUPABASE_SERVICE_ROLE_KEY` ni `RESEND_API_KEY` en el repositorio (solo variables de Netlify).
- Prueba la nota de seguridad en https://securityheaders.com tras publicar.
