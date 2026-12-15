// Función TEMPORAL de migración: carga filas y fotos en un proyecto nuevo usando la clave de servicio que Supabase
// inyecta en la función (nadie la ve ni la copia). Protegida por IMPORT_SECRET. Se ELIMINA al terminar la migración.
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (!Deno.env.get('IMPORT_SECRET') || req.headers.get('x-import-secret') !== Deno.env.get('IMPORT_SECRET')) return new Response('forbidden', { status: 403 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const b = await req.json();
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  if (b.action === 'rows') {
    const { error } = await db.from(b.table).upsert(b.rows, { onConflict: b.conflict || 'id' });
    return error ? json({ error: error.message }, 400) : json({ ok: b.rows.length });
  }
  if (b.action === 'file') {
    const bytes = Uint8Array.from(atob(b.base64), (c) => c.charCodeAt(0));
    const { error } = await db.storage.from('media').upload(b.path, bytes, { contentType: b.contentType, upsert: true, cacheControl: '31536000' });
    return error ? json({ error: error.message }, 400) : json({ ok: b.path });
  }
  if (b.action === 'invite') { // envía al correo indicado la invitación para crear su contraseña y lo registra como administrador
    const { data, error } = await db.auth.admin.inviteUserByEmail(b.email, { redirectTo: b.redirectTo });
    if (error && !/already/i.test(error.message)) return json({ error: error.message }, 400);
    let id = data?.user?.id;
    if (!id) { const l = await db.auth.admin.listUsers({ perPage: 200 }); id = l.data.users.find((u) => u.email === b.email)?.id; }
    if (!id) return json({ error: 'usuario no encontrado' }, 400);
    const { error: e2 } = await db.from('admin_profiles').upsert({ user_id: id, nombre: b.nombre, rol: 'admin', activo: true });
    return e2 ? json({ error: e2.message }, 400) : json({ ok: id });
  }
  if (b.action === 'verificar') {
    const t = async (n: string) => (await db.from(n).select('*', { count: 'exact', head: true })).count;
    const o = await db.storage.from('media').list('productos', { limit: 1000 });
    return json({ productos: await t('productos'), categorias: await t('categorias'), articulos: await t('articulos'), carpetas_fotos: o.data?.length });
  }
  return json({ error: 'acción desconocida' }, 400);
});
