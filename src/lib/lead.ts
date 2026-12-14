import { supabaseBrowser } from './supabase';
import type { Item } from './cart';

export type LeadInput = { tipo: 'cotizacion' | 'contacto'; nombre: string; empresa: string; telefono: string; email: string; comentarios: string; items: Item[] };

const utm = () => {
  const q = new URLSearchParams(window.location.search);
  const g = (k: string) => q.get(k) || undefined;
  return { utm_source: g('utm_source'), utm_medium: g('utm_medium'), utm_campaign: g('utm_campaign'), utm_term: g('utm_term'), utm_content: g('utm_content') };
};

/** Envía la solicitud mediante la función crear_cotizacion (SECURITY DEFINER) de Supabase. Es idempotente por `key`. */
export async function enviarSolicitud(d: LeadInput, key: string): Promise<{ numero: string; duplicada: boolean }> {
  const payload = {
    idempotency_key: key, tipo: d.tipo, origen: 'web',
    contacto: { nombre: d.nombre, email: d.email, telefono: d.telefono, empresa: d.empresa || undefined },
    comentarios: d.comentarios,
    consentimiento_respuesta: true, consentimiento_comercial: false,
    pagina_origen: window.location.pathname, pagina_aterrizaje: window.location.pathname, referrer: document.referrer || undefined, ...utm(),
    items: d.items.map((i) => ({ producto_id: i.producto_id, nombre: i.nombre, sku: i.sku || undefined, cantidad: i.cantidad, talla: i.talla })),
  };
  const { data, error } = await supabaseBrowser().rpc('crear_cotizacion', { payload });
  if (error) throw new Error(error.message);
  return { numero: data.numero as string, duplicada: Boolean(data.duplicada) };
}
