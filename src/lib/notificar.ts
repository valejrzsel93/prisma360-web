import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Aviso por correo de cada nueva solicitud (proveedor: Resend). Variables de entorno (solo servidor):
 *   RESEND_API_KEY  clave de Resend (obligatoria para enviar)
 *   NOTIFY_TO       destinatarios separados por coma (por defecto prisma360spa@gmail.com)
 *   NOTIFY_FROM     remitente; por defecto "Prisma 360 <onboarding@resend.dev>" (solo entrega al dueño de la cuenta de Resend).
 *                   Con dominio propio verificado en Resend: "Prisma 360 <avisos@tudominio.cl>"
 */
type Fila = {
  id: string; cotizacion_id: string; intentos: number;
  cotizaciones: {
    numero: string; tipo: string; comentarios: string | null;
    contactos: { nombre: string; email: string; telefono: string | null } | null; empresas: { nombre: string } | null;
    cotizacion_items: { nombre_producto: string; cantidad: number; talla: string | null }[];
  } | null;
};
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const MAX_INTENTOS = 5;

function componer(f: Fila) {
  const c = f.cotizaciones!, k = c.contactos;
  const items = c.cotizacion_items.map((i) => `${i.cantidad} × ${i.nombre_producto}${i.talla ? ` (talla ${i.talla})` : ''}`);
  const tipo = c.tipo === 'contacto' ? 'consulta' : 'cotización';
  const lineas = [`Nueva ${tipo} ${c.numero}`, `Nombre: ${k?.nombre ?? '—'}`, `Empresa: ${c.empresas?.nombre ?? '—'}`, `Correo: ${k?.email ?? '—'}`, `Teléfono: ${k?.telefono ?? '—'}`,
    '', 'Requerimiento:', c.comentarios ?? '—', ...(items.length ? ['', 'Productos:', ...items.map((x) => `- ${x}`)] : [])];
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px"><h2 style="margin:0 0 12px">Nueva ${tipo} ${esc(c.numero)}</h2>
<p><b>${esc(k?.nombre ?? '—')}</b>${c.empresas ? ` · ${esc(c.empresas.nombre)}` : ''}<br>${esc(k?.email ?? '')} · ${esc(k?.telefono ?? '')}</p>
<p style="white-space:pre-line;background:#f5f5f4;padding:12px;border-radius:8px">${esc(c.comentarios ?? '')}</p>
${items.length ? `<p><b>Productos</b></p><ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<p style="color:#666;font-size:12px">Responde este correo para escribirle al cliente. Gestiona la solicitud en el panel de administración.</p></div>`;
  return { subject: `Nueva ${tipo} ${c.numero} — ${k?.nombre ?? ''}`.trim(), text: lineas.join('\n'), html, replyTo: k?.email };
}

/** Envía una notificación pendiente y registra el resultado en la tabla `notificaciones`. */
export async function enviarNotificacion(db: SupabaseClient, id: string): Promise<'enviada' | 'pendiente' | 'fallida' | 'omitida'> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return 'omitida'; // sin clave: la notificación queda pendiente
  const { data } = await db.from('notificaciones').select('id,cotizacion_id,intentos,cotizaciones(numero,tipo,comentarios,contactos(nombre,email,telefono),empresas(nombre),cotizacion_items(nombre_producto,cantidad,talla))')
    .eq('id', id).eq('estado', 'pendiente').maybeSingle();
  const f = data as unknown as Fila | null;
  if (!f || !f.cotizaciones) return 'omitida';
  const para = (process.env.NOTIFY_TO || 'prisma360spa@gmail.com').split(',').map((s) => s.trim()).filter(Boolean);
  const m = componer(f);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `notif-${f.id}` },
      body: JSON.stringify({ from: process.env.NOTIFY_FROM || 'Prisma 360 <onboarding@resend.dev>', to: para, subject: m.subject, html: m.html, text: m.text, reply_to: m.replyTo }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${r.status} ${j.message || j.name || 'error de Resend'}`);
    await db.from('notificaciones').update({ estado: 'enviada', enviada_at: new Date().toISOString(), intentos: f.intentos + 1, proveedor_id: j.id, destinatario: para.join(','), ultimo_error: null }).eq('id', f.id);
    return 'enviada';
  } catch (e) {
    const n = f.intentos + 1;
    await db.from('notificaciones').update({ intentos: n, ultimo_error: String((e as Error).message).slice(0, 300), estado: n >= MAX_INTENTOS ? 'fallida' : 'pendiente' }).eq('id', f.id);
    return n >= MAX_INTENTOS ? 'fallida' : 'pendiente';
  }
}
