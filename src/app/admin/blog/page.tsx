'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { slugify } from '@/lib/admin';
import { supabaseBrowser } from '@/lib/supabase';

type A = { id: string; titulo: string; slug: string; extracto: string | null; contenido: string; autor: string; estado: 'borrador' | 'publicado'; publicado_at: string | null; seo_titulo: string | null; seo_descripcion: string | null };

export default function Blog() {
  const db = supabaseBrowser();
  const [filas, setFilas] = useState<A[]>([]);
  const [ed, setEd] = useState<A | null>(null);
  const [msg, setMsg] = useState('');
  const cargar = useCallback(async () => { const { data, error } = await db.from('articulos').select('*').order('created_at', { ascending: false }); if (error) setMsg(error.message); else setFilas(data as A[]); }, [db]);
  useEffect(() => { cargar(); }, [cargar]);
  const nuevo = (): A => ({ id: '', titulo: '', slug: '', extracto: '', contenido: '', autor: 'Equipo Prisma 360', estado: 'borrador', publicado_at: null, seo_titulo: '', seo_descripcion: '' });
  async function guardar(e: FormEvent) {
    e.preventDefault(); if (!ed) return;
    const fila = { titulo: ed.titulo, slug: ed.slug || slugify(ed.titulo), extracto: ed.extracto || null, contenido: ed.contenido, autor: ed.autor, estado: ed.estado,
      publicado_at: ed.estado === 'publicado' ? ed.publicado_at ?? new Date().toISOString() : null, seo_titulo: ed.seo_titulo || null, seo_descripcion: ed.seo_descripcion || null, updated_at: new Date().toISOString() };
    const r = ed.id ? await db.from('articulos').update(fila).eq('id', ed.id) : await db.from('articulos').insert(fila);
    if (r.error) { setMsg(r.error.message); return; }
    setMsg(ed.estado === 'publicado' ? 'Artículo publicado.' : 'Borrador guardado.'); setEd(null); cargar();
  }
  return (
    <div>
      <div className="flex items-center gap-3"><h1 className="text-3xl font-extrabold">Blog</h1><button className="btn-primary ml-auto !py-2" onClick={() => setEd(nuevo())}>Nuevo artículo</button></div>
      {msg && <p role="status" className="mt-3 rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
      {ed ? (
        <form onSubmit={guardar} className="card mt-6 space-y-4 p-6">
          <div><label className="label" htmlFor="t">Título *</label><input id="t" required className="input" value={ed.titulo} onChange={(e) => setEd({ ...ed, titulo: e.target.value })} /></div>
          <div><label className="label" htmlFor="x">Extracto</label><input id="x" className="input" value={ed.extracto ?? ''} onChange={(e) => setEd({ ...ed, extracto: e.target.value })} /></div>
          <div><label className="label" htmlFor="c">Contenido</label><textarea id="c" rows={12} className="input" value={ed.contenido} onChange={(e) => setEd({ ...ed, contenido: e.target.value })} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="st">Título SEO</label><input id="st" className="input" value={ed.seo_titulo ?? ''} onChange={(e) => setEd({ ...ed, seo_titulo: e.target.value })} /></div>
            <div><label className="label" htmlFor="sd">Descripción SEO</label><input id="sd" className="input" value={ed.seo_descripcion ?? ''} onChange={(e) => setEd({ ...ed, seo_descripcion: e.target.value })} /></div>
            <div><label className="label" htmlFor="es">Estado</label><select id="es" className="input" value={ed.estado} onChange={(e) => setEd({ ...ed, estado: e.target.value as A['estado'] })}><option value="borrador">Borrador</option><option value="publicado">Publicado</option></select></div>
          </div>
          <div className="flex gap-3"><button className="btn-primary">Guardar</button><button type="button" className="btn-ghost" onClick={() => setEd(null)}>Cancelar</button></div>
        </form>
      ) : (
        <ul className="card mt-6 divide-y divide-grafito/10">{filas.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 p-4 text-sm"><strong>{a.titulo}</strong><span className="rounded bg-gris-100 px-2 py-0.5 text-xs font-bold">{a.estado}</span>
            <button className="ml-auto font-bold text-naranja-700 hover:underline" onClick={() => setEd(a)}>Editar</button></li>))}
          {filas.length === 0 && <li className="p-5 text-sm text-grafito/70">No hay artículos.</li>}</ul>
      )}
    </div>
  );
}
