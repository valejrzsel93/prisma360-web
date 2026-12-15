'use client';
import { useState, type ChangeEvent } from 'react';
import { parseCSV, slugify } from '@/lib/admin';
import { supabaseBrowser } from '@/lib/supabase';

type Fila = Record<string, string>;
const COLUMNAS = 'nombre, marca, sku, categoria_slug, descripcion_corta, descripcion, activo (si/no), slug (opcional)';

export default function Importar() {
  const db = supabaseBrowser();
  const [filas, setFilas] = useState<Fila[]>([]);
  const [plan, setPlan] = useState<{ nuevos: number; actualiza: number; errores: string[] } | null>(null);
  const [msg, setMsg] = useState('');
  async function leer(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    const rows = parseCSV(await f.text()); setFilas(rows); setMsg('');
    const slugs = rows.map((r) => r.slug || slugify(r.nombre || ''));
    const { data } = await db.from('productos').select('slug').in('slug', slugs.filter(Boolean));
    const ya = new Set((data ?? []).map((x) => x.slug as string));
    const errores = rows.flatMap((r, i) => (r.nombre ? [] : [`Fila ${i + 2}: falta el nombre`]));
    setPlan({ nuevos: slugs.filter((s) => s && !ya.has(s)).length, actualiza: slugs.filter((s) => ya.has(s)).length, errores });
  }
  async function aplicar() {
    const { data: cats } = await db.from('categorias').select('id,slug'); const porSlug = new Map((cats ?? []).map((c) => [c.slug as string, c.id as string]));
    let ok = 0; const fallos: string[] = [];
    for (const r of filas) {
      if (!r.nombre) continue;
      const slug = r.slug || slugify(r.nombre);
      const fila: Record<string, unknown> = { nombre: r.nombre, slug, updated_at: new Date().toISOString() };
      if (r.marca) fila.marca = r.marca; if (r.sku) fila.sku = r.sku; if (r.descripcion_corta) fila.descripcion_corta = r.descripcion_corta; if (r.descripcion) fila.descripcion = r.descripcion;
      if (r.categoria_slug && porSlug.get(r.categoria_slug)) fila.categoria_id = porSlug.get(r.categoria_slug);
      if (r.activo) fila.activo = /^(si|sí|1|true|x)$/i.test(r.activo);
      const { error } = await db.from('productos').upsert(fila, { onConflict: 'slug' }); // actualiza si el slug existe: nunca duplica
      if (error) fallos.push(`${r.nombre}: ${error.message}`); else ok++;
    }
    setMsg(`Importación terminada: ${ok} producto(s) creados o actualizados${fallos.length ? `; ${fallos.length} con error (${fallos.slice(0, 3).join(' | ')})` : ''}.`);
  }
  return (
    <div>
      <h1 className="text-3xl font-extrabold">Importar productos desde CSV</h1>
      <p className="mt-2 text-sm text-grafito/70">Columnas: {COLUMNAS}. Si el identificador (slug) ya existe, el producto se actualiza en lugar de duplicarse.</p>
      <input type="file" accept=".csv,text/csv" onChange={leer} className="input mt-6" aria-label="Archivo CSV" />
      {plan && (
        <div className="card mt-6 p-5 text-sm"><p><strong>{filas.length}</strong> filas · <strong>{plan.nuevos}</strong> nuevos · <strong>{plan.actualiza}</strong> se actualizarán</p>
          {plan.errores.map((e) => <p key={e} className="text-red-700">{e}</p>)}
          <button className="btn-primary mt-4" onClick={aplicar} disabled={plan.errores.length > 0 || filas.length === 0}>Aplicar importación</button></div>
      )}
      {msg && <p role="status" className="mt-4 rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
    </div>
  );
}
