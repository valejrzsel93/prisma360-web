'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

type Fila = { id: string; nombre: string; slug: string; marca: string | null; activo: boolean; destacado: boolean; imagenes: unknown[] | null; categorias: { nombre: string } | null };

export default function Productos() {
  const db = supabaseBrowser();
  const [filas, setFilas] = useState<Fila[]>([]);
  const [q, setQ] = useState('');
  const [vis, setVis] = useState<'todos' | 'visibles' | 'ocultos'>('todos');
  const [msg, setMsg] = useState('');
  const cargar = useCallback(async () => {
    const { data, error } = await db.from('productos').select('id,nombre,slug,marca,activo,destacado,imagenes,categorias(nombre)').order('nombre').limit(2000);
    if (error) setMsg(error.message); else setFilas(data as unknown as Fila[]);
  }, [db]);
  useEffect(() => { cargar(); }, [cargar]);
  const ver = useMemo(() => filas.filter((f) => (vis === 'todos' || (vis === 'visibles') === f.activo) && (!q || (f.nombre + ' ' + (f.marca ?? '')).toLowerCase().includes(q.toLowerCase()))), [filas, q, vis]);
  async function alternar(f: Fila) {
    const { error } = await db.from('productos').update({ activo: !f.activo, updated_at: new Date().toISOString() }).eq('id', f.id);
    if (error) setMsg(error.message); else { setMsg(`"${f.nombre}" ahora está ${f.activo ? 'oculto' : 'visible'}. El sitio público se actualiza en menos de 1 minuto.`); cargar(); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="text-3xl font-extrabold">Productos <span className="text-base font-semibold text-grafito/60">({ver.length} de {filas.length})</span></h1>
        <div className="ml-auto flex flex-wrap gap-2">
          <input aria-label="Buscar producto" placeholder="Buscar…" className="input !w-52 !py-2" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Visibilidad" className="input !w-auto !py-2" value={vis} onChange={(e) => setVis(e.target.value as typeof vis)}><option value="todos">Todos</option><option value="visibles">Visibles</option><option value="ocultos">Ocultos</option></select>
          <Link href="/admin/productos/nuevo" className="btn-primary !py-2">Nuevo producto</Link>
        </div>
      </div>
      {msg && <p role="status" className="mt-3 rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-grafito/10 text-xs uppercase tracking-wider text-grafito/60"><tr><th className="p-3">Producto</th><th>Marca</th><th>Categoría</th><th>Fotos</th><th>Visible</th><th /></tr></thead>
          <tbody>{ver.map((f) => (
            <tr key={f.id} className="border-b border-grafito/5">
              <td className="p-3 font-semibold">{f.nombre}</td><td>{f.marca}</td><td>{f.categorias?.nombre ?? <span className="text-red-600">Sin categoría</span>}</td>
              <td>{(f.imagenes ?? []).length || <span className="text-red-600">0</span>}</td>
              <td><button role="switch" aria-checked={f.activo} aria-label={`Visible: ${f.nombre}`} onClick={() => alternar(f)} className={`h-6 w-11 rounded-full p-0.5 transition ${f.activo ? 'bg-naranja' : 'bg-grafito/25'}`}><span className={`block h-5 w-5 rounded-full bg-white transition ${f.activo ? 'translate-x-5' : ''}`} /></button></td>
              <td className="pr-3 text-right"><Link className="font-bold text-naranja-700 hover:underline" href={`/admin/productos/editar?id=${f.id}`}>Editar</Link></td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
