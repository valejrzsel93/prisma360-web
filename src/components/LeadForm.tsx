'use client';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { useCart } from '@/lib/cart';
import { enviarSolicitud } from '@/lib/lead';

/** Formulario compartido: /cotizar (con lista de productos) y /contacto (solo consulta). */
export function LeadForm({ tipo }: { tipo: 'cotizacion' | 'contacto' }) {
  const { items, update, remove, clear } = useCart();
  const key = useRef<string>(typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random());
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'ok' | 'error'>('idle');
  const [numero, setNumero] = useState('');
  const [error, setError] = useState('');
  const esCot = tipo === 'cotizacion';

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get('website')) { setEstado('ok'); setNumero('—'); return; } // campo trampa: un robot lo completó
    setEstado('enviando'); setError('');
    try {
      const r = await enviarSolicitud({
        tipo, nombre: String(f.get('nombre')).trim(), empresa: String(f.get('empresa') || '').trim(), telefono: String(f.get('telefono')).trim(),
        email: String(f.get('email')).trim(), comentarios: String(f.get('comentarios')).trim(), items: esCot ? items : [],
      }, key.current);
      setNumero(r.numero); setEstado('ok'); if (esCot) clear();
    } catch (err) {
      setEstado('error'); setError('No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo, o escríbenos por WhatsApp.');
      console.error(err);
    }
  }

  if (estado === 'ok') {
    return (
      <div className="card p-8" role="status">
        <h2 className="text-2xl font-extrabold">¡Recibimos tu {esCot ? 'solicitud' : 'consulta'}!</h2>
        <p className="mt-3 text-grafito/80">Número de seguimiento: <strong>{numero}</strong>. Nuestro equipo comercial te responderá a la brevedad.</p>
        <Link className="btn-primary mt-6" href="/catalogo">Volver al catálogo</Link>
      </div>
    );
  }

  const datos = (
    <div className="card space-y-4 p-6">
      <h2 className="text-lg font-bold">Tus datos</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="nombre">Nombre y apellido *</label><input id="nombre" required minLength={3} autoComplete="name" className="input" name="nombre" /></div>
        <div><label className="label" htmlFor="empresa">Nombre de la empresa (opcional)</label><input id="empresa" autoComplete="organization" className="input" name="empresa" /></div>
        <div><label className="label" htmlFor="telefono">Teléfono *</label><input id="telefono" type="tel" required minLength={8} autoComplete="tel" className="input" placeholder="+56 9 1234 5678" name="telefono" /></div>
        <div><label className="label" htmlFor="email">Correo electrónico *</label><input id="email" type="email" required autoComplete="email" className="input" name="email" /></div>
      </div>
      <div><label className="label" htmlFor="comentarios">Consulta o requerimiento *</label><textarea id="comentarios" name="comentarios" required minLength={5} maxLength={3000} rows={5} className="input" placeholder="Cuéntanos qué necesitas." /></div>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" name="website" />
      <label className="flex gap-3 text-sm"><input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-naranja" name="c1" /><span>He leído y acepto la <Link className="text-naranja-700 underline" href="/privacidad">política de privacidad</Link>. Usarán mis datos solo para responder esta solicitud. *</span></label>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!esCot && <button className="btn-primary" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Enviar consulta'}</button>}
    </div>
  );

  if (!esCot) return <form onSubmit={onSubmit}>{datos}</form>;
  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      {datos}
      <div className="card h-fit p-6 max-lg:order-first">
        <h2 className="text-lg font-bold">Productos ({items.length})</h2>
        {items.length === 0 ? (
          <p className="mt-3 text-sm text-grafito/70">Aún no agregaste productos. Puedes <Link className="text-naranja-700 underline" href="/catalogo">explorar el catálogo</Link> o enviar tu consulta igualmente.</p>
        ) : (
          <ul className="mt-3 divide-y divide-grafito/10">
            {items.map((i) => (
              <li key={i.producto_id + (i.talla ?? '')} className="py-3">
                <Link href={`/catalogo/${i.slug}`} className="text-sm font-bold hover:text-naranja-700">{i.nombre}</Link>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <label className="flex items-center gap-1">Cant.
                    <input type="number" min={1} max={1000000} aria-label={`Cantidad de ${i.nombre}`} className="input !w-20 !py-1.5" value={i.cantidad}
                      onChange={(e) => update(i.producto_id, i.talla, { cantidad: Math.min(1_000_000, Math.max(1, Number(e.target.value) || 1)) })} />
                  </label>
                  {i.talla && <span className="text-grafito/70">Talla {i.talla}</span>}
                  <button type="button" className="ml-auto min-h-[44px] px-2 text-sm font-semibold text-naranja-700 hover:underline" onClick={() => remove(i.producto_id, i.talla)}>Quitar<span className="sr-only"> {i.nombre}</span></button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <button className="btn-primary mt-6 w-full" disabled={estado === 'enviando'}>{estado === 'enviando' ? 'Enviando…' : 'Solicitar cotización'}</button>
      </div>
    </form>
  );
}
