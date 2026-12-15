import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { enviarAviso } from '@/lib/notificar';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Recibe las solicitudes del cotizador y del formulario de contacto y las registra con la función
 * solicitud_publica de Supabase (valida, limita el uso y llama a crear_cotizacion, que está cerrada al público).
 * No usa claves privadas de Supabase; la única clave secreta del servidor es RESEND_API_KEY.
 */
const intentos = new Map<string, number[]>();
const limitado = (ip: string) => {
  const ahora = Date.now(); const v = (intentos.get(ip) ?? []).filter((t) => ahora - t < 10 * 60_000);
  v.push(ahora); intentos.set(ip, v); return v.length > 10; // máx. 10 solicitudes cada 10 minutos por IP
};
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function POST(req: Request) {
  const ip = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'desconocida';
  if (limitado(ip)) return NextResponse.json({ error: 'Demasiadas solicitudes. Inténtalo en unos minutos.' }, { status: 429 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 }); }

  if (txt(b.website, 50)) return NextResponse.json({ numero: '—', duplicada: false }); // campo trampa: un robot lo completó

  const c = (b.contacto ?? {}) as Record<string, unknown>;
  const nombre = txt(c.nombre, 120), email = txt(c.email, 160).toLowerCase(), telefono = txt(c.telefono, 40), empresa = txt(c.empresa, 160);
  const comentarios = txt(b.comentarios, 3000), key = txt(b.idempotency_key, 80);
  if (nombre.length < 3 || telefono.length < 8 || comentarios.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || key.length < 8)
    return NextResponse.json({ error: 'Revisa los datos del formulario.' }, { status: 400 });
  if (b.consentimiento_respuesta !== true) return NextResponse.json({ error: 'Debes aceptar la política de privacidad.' }, { status: 400 });

  const itemsIn = Array.isArray(b.items) ? b.items.slice(0, 60) : [];
  const items = itemsIn.map((i: Record<string, unknown>) => ({
    producto_id: typeof i.producto_id === 'string' && /^[0-9a-f-]{36}$/i.test(i.producto_id) ? i.producto_id : undefined,
    nombre: txt(i.nombre, 300), sku: txt(i.sku, 80) || undefined, talla: txt(i.talla, 40) || undefined,
    cantidad: Math.min(1_000_000, Math.max(1, Math.floor(Number(i.cantidad) || 1))),
  })).filter((i) => i.nombre);

  const payload = {
    idempotency_key: key, tipo: b.tipo === 'contacto' ? 'contacto' : 'cotizacion', origen: 'web',
    contacto: { nombre, email, telefono, empresa: empresa || undefined }, comentarios, items,
    consentimiento_respuesta: true, consentimiento_comercial: false,
    pagina_origen: txt(b.pagina_origen, 500), pagina_aterrizaje: txt(b.pagina_aterrizaje, 500), referrer: txt(b.referrer, 500),
    utm_source: txt(b.utm_source, 200), utm_medium: txt(b.utm_medium, 200), utm_campaign: txt(b.utm_campaign, 200), utm_term: txt(b.utm_term, 200), utm_content: txt(b.utm_content, 200),
  };

  // Solo clave pública: la función solicitud_publica valida, limita el uso y registra la solicitud.
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.rpc('solicitud_publica', { payload });
  if (error) {
    console.error('solicitud_publica falló:', error.code, error.message);
    const limite = /limite_excedido/.test(error.message);
    return NextResponse.json({ error: limite ? 'Recibimos muchas solicitudes con estos datos. Inténtalo más tarde o escríbenos por WhatsApp.' : 'No pudimos registrar tu solicitud.' }, { status: limite ? 429 : 500 });
  }
  if (!data.duplicada) {
    // Aviso por correo al equipo comercial; si falla, la notificación queda pendiente y se puede reenviar desde el panel.
    const r = await enviarAviso({ numero: data.numero, tipo: payload.tipo, nombre, empresa: empresa || undefined, email, telefono, comentarios,
      items: items.map((i) => ({ nombre: i.nombre, cantidad: i.cantidad, talla: i.talla })) }, `solicitud-${data.id}`);
    await db.rpc('marcar_notificacion', { p_cotizacion: data.id, p_estado: r.ok ? 'enviada' : 'pendiente', p_proveedor: r.ok ? r.id : null, p_destinatario: r.ok ? r.para : null, p_error: r.ok ? null : r.error });
  }
  return NextResponse.json({ numero: data.numero, duplicada: Boolean(data.duplicada) });
}
