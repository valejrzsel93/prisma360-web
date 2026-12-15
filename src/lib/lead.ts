import type { Item } from './cart';

export type LeadInput = { tipo: 'cotizacion' | 'contacto'; nombre: string; empresa: string; telefono: string; email: string; comentarios: string; items: Item[] };

const utm = () => {
  const q = new URLSearchParams(window.location.search);
  const g = (k: string) => q.get(k) || undefined;
  return { utm_source: g('utm_source'), utm_medium: g('utm_medium'), utm_campaign: g('utm_campaign'), utm_term: g('utm_term'), utm_content: g('utm_content') };
};

/** Envía la solicitud al servidor (/api/solicitud), que la registra en Supabase. Es idempotente por `key`. */
export async function enviarSolicitud(d: LeadInput, key: string, website = ''): Promise<{ numero: string; duplicada: boolean }> {
  const body = {
    idempotency_key: key, tipo: d.tipo, website,
    contacto: { nombre: d.nombre, email: d.email, telefono: d.telefono, empresa: d.empresa || undefined },
    comentarios: d.comentarios, consentimiento_respuesta: true,
    pagina_origen: window.location.pathname, pagina_aterrizaje: window.location.pathname, referrer: document.referrer || undefined, ...utm(),
    items: d.items.map((i) => ({ producto_id: i.producto_id, nombre: i.nombre, sku: i.sku || undefined, cantidad: i.cantidad, talla: i.talla })),
  };
  const r = await fetch('/api/solicitud', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return { numero: j.numero as string, duplicada: Boolean(j.duplicada) };
}
