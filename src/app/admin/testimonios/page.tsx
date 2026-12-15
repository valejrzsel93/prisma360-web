'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

type T = { id: string; autor: string; empresa: string | null; comentario: string; estrellas: number; autorizado: boolean; publicado: boolean };

export default function Testimonios() {
  const db = supabaseBrowser();
  const [filas, setFilas] = useState<T[]>([]);
  const [msg, setMsg] = useState('');
  const cargar = useCallback(async () => { const { data, error } = await db.from('testimonios').select('*').order('created_at', { ascending: false }); if (error) setMsg(error.message); else setFilas(data as T[]); }, [db]);
  useEffect(() => { cargar(); }, [cargar]);
  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const { error } = await db.from('testimonios').insert({ autor: String(f.get('autor')), empresa: String(f.get('empresa')) || null, comentario: String(f.get('comentario')), estrellas: Number(f.get('estrellas')), autorizado: false, publicado: false });
    if (error) setMsg(error.message); else { e.currentTarget.reset(); setMsg('Testimonio guardado como borrador. No se publica hasta marcarlo como autorizado y publicado.'); cargar(); }
  }
  async function marcar(t: T, campo: 'autorizado' | 'publicado') {
    const { error } = await db.from('testimonios').update({ [campo]: !t[campo] }).eq('id', t.id); if (error) setMsg(error.message); else cargar();
  }
  async function borrar(t: T) { if (!confirm(`¿Eliminar el testimonio de ${t.autor}?`)) return; const { error } = await db.from('testimonios').delete().eq('id', t.id); if (error) setMsg(error.message); else cargar(); }
  return (
    <div>
      <h1 className="text-3xl font-extrabold">Testimonios</h1>
      <p className="mt-2 text-sm text-grafito/70">Solo se muestran en la web los testimonios con autorización del cliente <strong>y</strong> marcados como publicados.</p>
      {msg && <p role="status" className="mt-3 rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
      <form onSubmit={crear} className="card mt-6 grid gap-3 p-5 sm:grid-cols-2">
        <input name="autor" required placeholder="Autor *" className="input" /><input name="empresa" placeholder="Empresa" className="input" />
        <textarea name="comentario" required placeholder="Comentario *" rows={3} className="input sm:col-span-2" />
        <select name="estrellas" className="input" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} estrellas</option>)}</select>
        <button className="btn-primary">Agregar</button>
      </form>
      <ul className="mt-6 space-y-3">{filas.map((t) => (
        <li key={t.id} className="card p-4 text-sm"><p>“{t.comentario}”</p><p className="mt-1 font-bold">{t.autor}{t.empresa && ` · ${t.empresa}`} · {'★'.repeat(t.estrellas)}</p>
          <div className="mt-3 flex flex-wrap gap-4">
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-naranja" checked={t.autorizado} onChange={() => marcar(t, 'autorizado')} />Autorizado por el cliente</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-naranja" checked={t.publicado} onChange={() => marcar(t, 'publicado')} />Publicado</label>
            <button className="ml-auto font-semibold text-red-700 hover:underline" onClick={() => borrar(t)}>Eliminar</button></div></li>))}
        {filas.length === 0 && <li className="text-sm text-grafito/70">Aún no hay testimonios.</li>}</ul>
    </div>
  );
}
