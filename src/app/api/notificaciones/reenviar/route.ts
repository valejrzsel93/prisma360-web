import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { enviarAviso } from '@/lib/notificar';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Reenvía los avisos pendientes. Solo personal del panel: se usa la sesión del usuario (las reglas RLS de Supabase exigen is_staff()). */
export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string, {
    auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: 'Sesión inválida' }, { status: 401 });
  const { data, error } = await db.from('notificaciones')
    .select('id,intentos,cotizaciones(numero,tipo,comentarios,contactos(nombre,email,telefono),empresas(nombre),cotizacion_items(nombre_producto,cantidad,talla))')
    .eq('estado', 'pendiente').order('created_at', { ascending: false }).limit(25);
  if (error) return NextResponse.json({ error: 'Sin permiso o error de lectura' }, { status: 403 });
  let enviadas = 0, fallidas = 0;
  for (const n of (data ?? []) as unknown as { id: string; intentos: number; cotizaciones: { numero: string; tipo: string; comentarios: string | null; contactos: { nombre: string; email: string; telefono: string | null } | null; empresas: { nombre: string } | null; cotizacion_items: { nombre_producto: string; cantidad: number; talla: string | null }[] } | null }[]) {
    const c = n.cotizaciones; if (!c?.contactos) continue;
    const r = await enviarAviso({ numero: c.numero, tipo: c.tipo, nombre: c.contactos.nombre, empresa: c.empresas?.nombre, email: c.contactos.email, telefono: c.contactos.telefono ?? '', comentarios: c.comentarios ?? '',
      items: c.cotizacion_items.map((i) => ({ nombre: i.nombre_producto, cantidad: i.cantidad, talla: i.talla ?? undefined })) }, `reenvio-${n.id}-${n.intentos}`);
    await db.from('notificaciones').update(r.ok ? { estado: 'enviada', enviada_at: new Date().toISOString(), intentos: n.intentos + 1, proveedor_id: r.id, destinatario: r.para, ultimo_error: null }
      : { intentos: n.intentos + 1, ultimo_error: r.error.slice(0, 300) }).eq('id', n.id);
    if (r.ok) enviadas++; else fallidas++;
  }
  return NextResponse.json({ enviadas, fallidas });
}
