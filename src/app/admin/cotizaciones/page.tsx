'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { descargarCSV, useStaff } from '@/lib/admin';
import { supabaseBrowser } from '@/lib/supabase';

const ESTADOS = ['nueva', 'contactado', 'cotizacion_enviada', 'en_negociacion', 'ganada', 'perdida', 'cerrada_sin_respuesta'] as const;
const ETQ: Record<string, string> = { nueva: 'Nueva', contactado: 'Contactado', cotizacion_enviada: 'Cotización enviada', en_negociacion: 'En negociación', ganada: 'Ganada', perdida: 'Perdida', cerrada_sin_respuesta: 'Cerrada sin respuesta' };
const ORIGENES = ['whatsapp', 'telefono', 'correo', 'otro'];

type Cot = {
  id: string; numero: string; estado: string; tipo: string; origen: string; comentarios: string | null; observaciones: string | null; created_at: string;
  region: string | null; comuna: string | null;
  contactos: { nombre: string; email: string; telefono: string | null; acepta_comunicaciones: boolean } | null;
  empresas: { nombre: string } | null;
  cotizacion_items: { id: string; nombre_producto: string; cantidad: number; talla: string | null; notas: string | null }[];
};
type Act = { id: string; tipo: string; detalle: string; created_at: string };

export default function Cotizaciones() {
  const { perfil, session } = useStaff();
  const db = supabaseBrowser();
  const [lista, setLista] = useState<Cot[]>([]);
  const [filtro, setFiltro] = useState('');
  const [sel, setSel] = useState<Cot | null>(null);
  const [acts, setActs] = useState<Act[]>([]);
  const [msg, setMsg] = useState('');
  const [manual, setManual] = useState(false);
  const [pend, setPend] = useState(0);
  const contarPend = useCallback(async () => { const { count } = await db.from('notificaciones').select('id', { count: 'exact', head: true }).eq('estado', 'pendiente'); setPend(count ?? 0); }, [db]);
  useEffect(() => { contarPend(); }, [contarPend]);
  async function reenviar() {
    const tk = (await db.auth.getSession()).data.session?.access_token;
    const r = await fetch('/api/notificaciones/reenviar', { method: 'POST', headers: { Authorization: `Bearer ${tk}` } }); const j = await r.json();
    setMsg(r.ok ? `Avisos reenviados: ${j.enviadas}; con error: ${j.fallidas}.` : j.error); contarPend();
  }

  const cargar = useCallback(async () => {
    let q = db.from('cotizaciones').select('id,numero,estado,tipo,origen,comentarios,observaciones,created_at,region,comuna,contactos(nombre,email,telefono,acepta_comunicaciones),empresas(nombre),cotizacion_items(id,nombre_producto,cantidad,talla,notas)').order('created_at', { ascending: false }).limit(500);
    if (filtro) q = q.eq('estado', filtro);
    const { data, error } = await q;
    if (error) setMsg('Error al cargar: ' + error.message); else setLista((data ?? []) as unknown as Cot[]);
  }, [db, filtro]);
  useEffect(() => { cargar(); }, [cargar]);

  async function abrir(c: Cot) {
    setSel(c);
    const { data } = await db.from('actividades').select('id,tipo,detalle,created_at').eq('cotizacion_id', c.id).order('created_at', { ascending: false });
    setActs((data ?? []) as Act[]);
  }
  async function cambiarEstado(estado: string) {
    if (!sel) return;
    if (estado === 'ganada' && perfil.rol !== 'admin' && !confirm('Marcar como GANADA queda registrado con tu usuario. ¿Continuar?')) return;
    const upd: Record<string, unknown> = { estado, updated_at: new Date().toISOString() };
    if (estado === 'ganada') { upd.ganada_confirmada_por = session.user.id; upd.ganada_confirmada_at = new Date().toISOString(); }
    const { error } = await db.from('cotizaciones').update(upd).eq('id', sel.id);
    if (error) { setMsg(error.message); return; }
    await db.from('actividades').insert({ cotizacion_id: sel.id, tipo: 'cambio_estado', detalle: `Estado: ${ETQ[sel.estado]} → ${ETQ[estado]}`, autor_id: session.user.id });
    setMsg('Estado actualizado.'); await cargar(); setSel({ ...sel, estado }); abrir({ ...sel, estado });
  }
  async function agregarNota(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!sel) return;
    const f = new FormData(e.currentTarget); const detalle = String(f.get('detalle')).trim(); if (!detalle) return;
    const { error } = await db.from('actividades').insert({ cotizacion_id: sel.id, tipo: String(f.get('tipo')), detalle, autor_id: session.user.id });
    if (error) { setMsg(error.message); return; }
    e.currentTarget.reset(); abrir(sel);
  }
  async function guardarObs(v: string) {
    if (!sel) return; const { error } = await db.from('cotizaciones').update({ observaciones: v }).eq('id', sel.id);
    setMsg(error ? error.message : 'Observaciones guardadas.');
  }
  async function registrarManual(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const { data, error } = await db.rpc('crear_cotizacion', { payload: {
      idempotency_key: crypto.randomUUID(), tipo: 'cotizacion', origen: String(f.get('origen')),
      contacto: { nombre: String(f.get('nombre')), email: String(f.get('email')), telefono: String(f.get('telefono')) || undefined, empresa: String(f.get('empresa')) || undefined },
      comentarios: String(f.get('comentarios')), consentimiento_respuesta: true, consentimiento_comercial: false, items: [] } });
    if (error) { setMsg(error.message); return; }
    setMsg(`Solicitud ${data.numero} registrada.`); setManual(false); cargar();
  }
  const exportar = () => descargarCSV(`cotizaciones-${new Date().toISOString().slice(0, 10)}.csv`, lista.map((c) => ({
    numero: c.numero, fecha: c.created_at, estado: c.estado, tipo: c.tipo, origen: c.origen, nombre: c.contactos?.nombre, email: c.contactos?.email,
    telefono: c.contactos?.telefono, empresa: c.empresas?.nombre, region: c.region, comuna: c.comuna, comentarios: c.comentarios,
    productos: c.cotizacion_items.map((i) => `${i.cantidad} x ${i.nombre_producto}${i.talla ? ` (talla ${i.talla})` : ''}`).join(' | ') })));

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="text-3xl font-extrabold">Cotizaciones y consultas</h1>
        <div className="ml-auto flex flex-wrap gap-2">
          <select aria-label="Filtrar por estado" className="input !w-auto !py-2" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todos los estados</option>{ESTADOS.map((s) => <option key={s} value={s}>{ETQ[s]}</option>)}
          </select>
          <button className="btn-ghost !py-2" onClick={exportar}>Exportar CSV</button>
          <button className="btn-primary !py-2" onClick={() => setManual(!manual)}>Registrar manualmente</button>
        </div>
      </div>
      {pend > 0 && <p className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-naranja/10 p-3 text-sm">Hay {pend} aviso(s) por correo sin enviar. <button className="font-bold text-naranja-700 underline" onClick={reenviar}>Reenviar ahora</button></p>}
      {msg && <p role="status" className="mt-3 rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
      {manual && (
        <form onSubmit={registrarManual} className="card mt-4 grid gap-3 p-5 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">Registro manual (llamada, WhatsApp, correo)</h2>
          <input name="nombre" required placeholder="Nombre *" className="input" /><input name="empresa" placeholder="Empresa" className="input" />
          <input name="email" type="email" required placeholder="Correo *" className="input" /><input name="telefono" placeholder="Teléfono" className="input" />
          <select name="origen" className="input">{ORIGENES.map((o) => <option key={o}>{o}</option>)}</select>
          <textarea name="comentarios" required placeholder="Requerimiento *" rows={3} className="input sm:col-span-2" />
          <button className="btn-primary sm:col-span-2">Guardar</button>
        </form>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <ul className="card max-h-[70vh] divide-y divide-grafito/10 overflow-auto">
          {lista.length === 0 && <li className="p-5 text-sm text-grafito/70">No hay solicitudes con este filtro.</li>}
          {lista.map((c) => (
            <li key={c.id}><button onClick={() => abrir(c)} className={`block w-full p-4 text-left hover:bg-gris-100 ${sel?.id === c.id ? 'bg-gris-100' : ''}`}>
              <span className="flex justify-between gap-2 text-sm"><strong>{c.numero}</strong><span className="rounded bg-grafito px-2 py-0.5 text-[11px] font-bold text-white">{ETQ[c.estado]}</span></span>
              <span className="mt-1 block text-sm">{c.contactos?.nombre}{c.empresas ? ` · ${c.empresas.nombre}` : ''}</span>
              <span className="block text-xs text-grafito/60">{new Date(c.created_at).toLocaleString('es-CL')} · {c.tipo} · {c.origen} · {c.cotizacion_items.length} productos</span>
            </button></li>
          ))}
        </ul>
        {sel ? (
          <section className="card space-y-4 p-5" aria-label={`Detalle ${sel.numero}`}>
            <h2 className="text-xl font-bold">{sel.numero}</h2>
            <p className="text-sm">{sel.contactos?.nombre} · <a className="text-naranja-700 underline" href={`mailto:${sel.contactos?.email}`}>{sel.contactos?.email}</a>{sel.contactos?.telefono && <> · {sel.contactos.telefono}</>}</p>
            <p className="whitespace-pre-line rounded-lg bg-gris-100 p-3 text-sm">{sel.comentarios}</p>
            {sel.cotizacion_items.length > 0 && <ul className="text-sm">{sel.cotizacion_items.map((i) => <li key={i.id}>{i.cantidad} × {i.nombre_producto}{i.talla && ` (talla ${i.talla})`}</li>)}</ul>}
            <div><label className="label" htmlFor="estado">Estado</label>
              <select id="estado" className="input" value={sel.estado} onChange={(e) => cambiarEstado(e.target.value)}>{ESTADOS.map((s) => <option key={s} value={s}>{ETQ[s]}</option>)}</select></div>
            <div><label className="label" htmlFor="obs">Observaciones internas</label>
              <textarea id="obs" className="input" rows={2} defaultValue={sel.observaciones ?? ''} onBlur={(e) => guardarObs(e.target.value)} /></div>
            <form onSubmit={agregarNota} className="flex flex-wrap gap-2">
              <select name="tipo" className="input !w-auto"><option value="nota">Nota</option><option value="llamada">Llamada</option><option value="correo">Correo</option><option value="whatsapp">WhatsApp</option><option value="reunion">Reunión</option></select>
              <input name="detalle" placeholder="Seguimiento…" className="input min-w-0 flex-1" /><button className="btn-primary !py-2">Agregar</button>
            </form>
            <ul className="space-y-2 text-sm">{acts.map((a) => <li key={a.id} className="border-l-2 border-naranja pl-3"><span className="text-xs text-grafito/60">{new Date(a.created_at).toLocaleString('es-CL')} · {a.tipo}</span><br />{a.detalle}</li>)}</ul>
          </section>
        ) : <p className="card p-6 text-sm text-grafito/70">Selecciona una solicitud para ver su detalle y seguimiento.</p>}
      </div>
    </div>
  );
}
