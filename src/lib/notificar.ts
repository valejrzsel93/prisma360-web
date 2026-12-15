/**
 * Aviso por correo de cada nueva solicitud (Resend). Variables de entorno SOLO del servidor:
 *   RESEND_API_KEY  clave de Resend (obligatoria para enviar)
 *   NOTIFY_TO       destinatarios separados por coma (por defecto prisma360spa@gmail.com)
 *   NOTIFY_FROM     remitente. Sin dominio verificado se usa "Prisma 360 <onboarding@resend.dev>" (Resend solo entrega al dueño de la cuenta);
 *                   con dominio verificado: "Prisma 360 <avisos@tudominio.cl>"
 */
export type DatosAviso = {
  numero: string; tipo: string; nombre: string; empresa?: string; email: string; telefono: string; comentarios: string;
  items: { nombre: string; cantidad: number; talla?: string }[];
};
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function componerAviso(d: DatosAviso) {
  const tipo = d.tipo === 'contacto' ? 'consulta' : 'cotización';
  const items = d.items.map((i) => `${i.cantidad} × ${i.nombre}${i.talla ? ` (talla ${i.talla})` : ''}`);
  const text = [`Nueva ${tipo} ${d.numero}`, `Nombre: ${d.nombre}`, `Empresa: ${d.empresa || '—'}`, `Correo: ${d.email}`, `Teléfono: ${d.telefono}`, '', 'Requerimiento:', d.comentarios,
    ...(items.length ? ['', 'Productos:', ...items.map((x) => `- ${x}`)] : [])].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px"><h2 style="margin:0 0 12px">Nueva ${tipo} ${esc(d.numero)}</h2>
<p><b>${esc(d.nombre)}</b>${d.empresa ? ` · ${esc(d.empresa)}` : ''}<br>${esc(d.email)} · ${esc(d.telefono)}</p>
<p style="white-space:pre-line;background:#f5f5f4;padding:12px;border-radius:8px">${esc(d.comentarios)}</p>
${items.length ? `<p><b>Productos</b></p><ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<p style="color:#666;font-size:12px">Responde este correo para escribirle al cliente. Gestiona la solicitud en el panel de administración.</p></div>`;
  return { subject: `Nueva ${tipo} ${d.numero} — ${d.nombre}`, text, html };
}

/** Envía el aviso con hasta 3 intentos. Devuelve el id de Resend o el último error. */
export async function enviarAviso(d: DatosAviso, idempotencia: string): Promise<{ ok: true; id: string; para: string } | { ok: false; error: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: 'RESEND_API_KEY no configurada' };
  const para = (process.env.NOTIFY_TO || 'prisma360spa@gmail.com').split(',').map((s) => s.trim()).filter(Boolean);
  const m = componerAviso(d);
  let error = '';
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencia },
        body: JSON.stringify({ from: process.env.NOTIFY_FROM || 'Prisma 360 <onboarding@resend.dev>', to: para, subject: m.subject, html: m.html, text: m.text, reply_to: d.email }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) return { ok: true, id: j.id as string, para: para.join(',') };
      error = `${r.status} ${j.message || j.name || 'error de Resend'}`;
      if (r.status < 500 && r.status !== 429) break; // errores de datos/clave no se reintentan
    } catch (e) { error = (e as Error).message; }
    await new Promise((ok) => setTimeout(ok, 800 * (i + 1)));
  }
  return { ok: false, error };
}
