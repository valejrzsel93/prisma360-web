'use client';
import { useEffect, useMemo, useState } from 'react';
import { descargarCSV } from '@/lib/admin';
import { supabaseBrowser } from '@/lib/supabase';

type C = { id: string; nombre: string; email: string; telefono: string | null; acepta_comunicaciones: boolean; created_at: string; empresas: { nombre: string; rut: string | null; cliente_confirmado: boolean } | null; cotizaciones: { id: string }[] };

export default function Clientes() {
  const db = supabaseBrowser();
  const [filas, setFilas] = useState<C[]>([]);
  const [q, setQ] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => { db.from('contactos').select('id,nombre,email,telefono,acepta_comunicaciones,created_at,empresas(nombre,rut,cliente_confirmado),cotizaciones(id)').order('created_at', { ascending: false }).limit(2000)
    .then(({ data, error }) => { if (error) setMsg(error.message); else setFilas(data as unknown as C[]); }); }, [db]);
  const ver = useMemo(() => filas.filter((f) => !q || `${f.nombre} ${f.email} ${f.empresas?.nombre ?? ''}`.toLowerCase().includes(q.toLowerCase())), [filas, q]);
  async function confirmar(c: C) {
    const { error } = await db.from('empresas').update({ cliente_confirmado: !c.empresas?.cliente_confirmado }).eq('nombre', c.empresas!.nombre);
    if (error) setMsg(error.message); else setFilas((x) => x.map((y) => (y.empresas?.nombre === c.empresas?.nombre ? { ...y, empresas: { ...y.empresas!, cliente_confirmado: !y.empresas!.cliente_confirmado } } : y)));
  }
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3"><h1 className="text-3xl font-extrabold">Clientes <span className="text-base font-semibold text-grafito/60">({ver.length})</span></h1>
        <div className="ml-auto flex gap-2"><input aria-label="Buscar cliente" placeholder="Buscar…" className="input !w-56 !py-2" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn-ghost !py-2" onClick={() => descargarCSV('clientes.csv', ver.map((c) => ({ nombre: c.nombre, email: c.email, telefono: c.telefono, empresa: c.empresas?.nombre, rut: c.empresas?.rut, solicitudes: c.cotizaciones.length, cliente_confirmado: c.empresas?.cliente_confirmado, acepta_comunicaciones: c.acepta_comunicaciones })))}>Exportar CSV</button></div></div>
      {msg && <p role="status" className="mt-3 rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
      <div className="card mt-6 overflow-x-auto"><table className="w-full text-left text-sm">
        <thead className="border-b border-grafito/10 text-xs uppercase tracking-wider text-grafito/60"><tr><th className="p-3">Contacto</th><th>Empresa</th><th>Teléfono</th><th>Solicitudes</th><th>Cliente confirmado</th></tr></thead>
        <tbody>{ver.map((c) => (<tr key={c.id} className="border-b border-grafito/5"><td className="p-3"><strong>{c.nombre}</strong><br /><a className="text-naranja-700 underline" href={`mailto:${c.email}`}>{c.email}</a></td><td>{c.empresas?.nombre}</td><td>{c.telefono}</td><td>{c.cotizaciones.length}</td>
          <td>{c.empresas ? <input type="checkbox" className="h-5 w-5 accent-naranja" checked={c.empresas.cliente_confirmado} onChange={() => confirmar(c)} aria-label={`Cliente confirmado: ${c.empresas.nombre}`} /> : '—'}</td></tr>))}
          {ver.length === 0 && <tr><td className="p-5 text-grafito/70" colSpan={5}>Aún no hay clientes registrados.</td></tr>}</tbody></table></div>
    </div>
  );
}
