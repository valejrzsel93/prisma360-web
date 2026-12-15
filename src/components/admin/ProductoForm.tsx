'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { slugify } from '@/lib/admin';
import { supabaseBrowser, SUPABASE_URL } from '@/lib/supabase';

type Img = { url: string; alt?: string; origen?: string; provisional?: boolean };
type Cat = { id: string; nombre: string; parent_id: string | null };
type P = {
  id?: string; nombre: string; slug: string; marca: string; sku: string; categoria_id: string; descripcion_corta: string; descripcion: string;
  espec: string; imagenes: Img[]; destacado: boolean; activo: boolean; imagenes_autorizadas: boolean; ficha_autorizada: boolean;
  seo_titulo: string; seo_descripcion: string; fuente_url: string;
};
const VACIO: P = { nombre: '', slug: '', marca: '', sku: '', categoria_id: '', descripcion_corta: '', descripcion: '', espec: '', imagenes: [], destacado: false, activo: true, imagenes_autorizadas: false, ficha_autorizada: false, seo_titulo: '', seo_descripcion: '', fuente_url: '' };

const aTexto = (o: Record<string, unknown> | null) => Object.entries(o ?? {}).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n');
const aObjeto = (t: string) => Object.fromEntries(t.split('\n').map((l) => l.trim()).filter((l) => l.includes(':')).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));

/** Convierte cualquier foto en un cuadrado de 1000×1000 con fondo blanco (WebP), como las fotos del catálogo. */
async function aFondoBlanco(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const S = 1000, M = 40;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  const k = Math.min((S - 2 * M) / bmp.width, (S - 2 * M) / bmp.height);
  const w = bmp.width * k, h = bmp.height * k; g.drawImage(bmp, (S - w) / 2, (S - h) / 2, w, h);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('No se pudo convertir la imagen'))), 'image/webp', 0.9));
}

export function ProductoForm({ id }: { id?: string }) {
  const router = useRouter();
  const db = supabaseBrowser();
  const [p, setP] = useState<P>(VACIO);
  const [cats, setCats] = useState<Cat[]>([]);
  const [msg, setMsg] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [cargado, setCargado] = useState(!id);

  useEffect(() => {
    (async () => {
      const c = await db.from('categorias').select('id,nombre,parent_id').order('orden'); setCats((c.data ?? []) as Cat[]);
      if (!id) return;
      const { data, error } = await db.from('productos').select('*').eq('id', id).maybeSingle();
      if (error || !data) { setMsg(error?.message ?? 'Producto no encontrado'); return; }
      setP({ ...VACIO, ...data, marca: data.marca ?? '', sku: data.sku ?? '', categoria_id: data.categoria_id ?? '', descripcion_corta: data.descripcion_corta ?? '', descripcion: data.descripcion ?? '',
        espec: aTexto(data.especificaciones), imagenes: data.imagenes ?? [], seo_titulo: data.seo_titulo ?? '', seo_descripcion: data.seo_descripcion ?? '', fuente_url: data.fuente_url ?? '' });
      setCargado(true);
    })();
  }, [db, id]);

  const set = <K extends keyof P>(k: K, v: P[K]) => setP((x) => ({ ...x, [k]: v }));

  async function subir(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []); if (!files.length) return;
    const slug = p.slug || slugify(p.nombre); if (!slug) { setMsg('Escribe primero el nombre del producto.'); return; }
    setMsg('Subiendo fotos…'); const nuevas: Img[] = [];
    for (const [i, f] of files.entries()) {
      try {
        const blob = await aFondoBlanco(f);
        const ruta = `productos/${slug}/${Date.now()}-${p.imagenes.length + i + 1}.webp`;
        const { error } = await db.storage.from('media').upload(ruta, blob, { contentType: 'image/webp', upsert: false });
        if (error) throw error;
        nuevas.push({ url: `${SUPABASE_URL}/storage/v1/object/public/media/${ruta}`, alt: p.nombre, origen: 'Subida desde el panel de Prisma 360', provisional: false });
      } catch (err) { setMsg('No se pudo subir una foto: ' + (err as Error).message); }
    }
    setP((x) => ({ ...x, imagenes: [...x.imagenes, ...nuevas] })); setMsg(nuevas.length ? `${nuevas.length} foto(s) subidas con fondo blanco. Guarda el producto para publicarlas.` : '');
    e.target.value = '';
  }

  async function guardar(e: FormEvent) {
    e.preventDefault(); setGuardando(true); setMsg('');
    const slug = (p.slug || slugify(p.nombre)).trim();
    const fila = {
      nombre: p.nombre.trim(), slug, marca: p.marca.trim() || null, sku: p.sku.trim() || null, categoria_id: p.categoria_id || null,
      descripcion_corta: p.descripcion_corta.trim() || null, descripcion: p.descripcion.trim() || null, especificaciones: aObjeto(p.espec),
      imagenes: p.imagenes, destacado: p.destacado, activo: p.activo, imagenes_autorizadas: p.imagenes_autorizadas, ficha_autorizada: p.ficha_autorizada,
      seo_titulo: p.seo_titulo.trim() || null, seo_descripcion: p.seo_descripcion.trim() || null, fuente_url: p.fuente_url.trim() || null, updated_at: new Date().toISOString(),
    };
    const r = id ? await db.from('productos').update(fila).eq('id', id) : await db.from('productos').insert(fila);
    setGuardando(false);
    if (r.error) { setMsg(r.error.code === '23505' ? 'Ya existe un producto con ese identificador (slug). Cambia el nombre o el slug para no duplicarlo.' : r.error.message); return; }
    setMsg('Producto guardado. Aparece en el sitio público en menos de 1 minuto.');
    if (!id) router.replace('/admin/productos');
  }

  async function eliminar() {
    if (!id || !confirm(`¿Eliminar definitivamente "${p.nombre}"? Esta acción no se puede deshacer. Si solo quieres sacarlo de la web, desmarca "Visible en el sitio".`)) return;
    const { error } = await db.from('productos').delete().eq('id', id);
    if (error) setMsg(error.code === '23503' ? 'No se puede eliminar: el producto aparece en cotizaciones. Ocúltalo desmarcando "Visible en el sitio".' : error.message);
    else router.replace('/admin/productos');
  }

  if (!cargado) return <p className="text-grafito/70">Cargando producto…</p>;
  const raices = cats.filter((c) => !c.parent_id);
  return (
    <form onSubmit={guardar} className="space-y-6">
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">{id ? 'Editar producto' : 'Nuevo producto'}</h1>
        <Link href="/admin/productos" className="ml-auto text-sm font-semibold text-naranja-700 hover:underline">← Volver a productos</Link></div>
      {msg && <p role="status" className="rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="nombre">Nombre comercial *</label><input id="nombre" required className="input" value={p.nombre} onChange={(e) => { set('nombre', e.target.value); if (!id && !p.slug) { /* el slug se completa al guardar */ } }} /></div>
        <div><label className="label" htmlFor="slug">Identificador en la URL (slug)</label><input id="slug" className="input" placeholder={slugify(p.nombre) || 'se genera del nombre'} value={p.slug} onChange={(e) => set('slug', slugify(e.target.value))} readOnly={Boolean(id)} /></div>
        <div><label className="label" htmlFor="marca">Marca</label><input id="marca" className="input" value={p.marca} onChange={(e) => set('marca', e.target.value)} /></div>
        <div><label className="label" htmlFor="sku">Código / modelo</label><input id="sku" className="input" value={p.sku} onChange={(e) => set('sku', e.target.value)} /></div>
        <div><label className="label" htmlFor="cat">Categoría</label>
          <select id="cat" className="input" value={p.categoria_id} onChange={(e) => set('categoria_id', e.target.value)}><option value="">— Sin categoría —</option>
            {raices.map((r) => { const hijos = cats.filter((c) => c.parent_id === r.id); return hijos.length ? <optgroup key={r.id} label={r.nombre}>{hijos.map((h) => <option key={h.id} value={h.id}>{h.nombre}</option>)}</optgroup> : <option key={r.id} value={r.id}>{r.nombre}</option>; })}
          </select></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="dc">Descripción corta</label><input id="dc" className="input" value={p.descripcion_corta} onChange={(e) => set('descripcion_corta', e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="d">Descripción</label><textarea id="d" rows={4} className="input" value={p.descripcion} onChange={(e) => set('descripcion', e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="esp">Características (una por línea, «Nombre: valor»)</label><textarea id="esp" rows={4} className="input font-mono" placeholder={'Material: Nitrilo\nColor: Negro'} value={p.espec} onChange={(e) => set('espec', e.target.value)} /></div>
      </div>
      <fieldset className="card p-6"><legend className="px-1 font-bold">Fotografías</legend>
        <p className="text-sm text-grafito/70">Se convierten automáticamente a 1000 × 1000 px con fondo blanco (WebP). La primera es la principal.</p>
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">{p.imagenes.map((im, i) => (
          <li key={im.url} className="rounded-lg bg-gris-100 p-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.url} alt={im.alt ?? ''} className="aspect-square w-full object-contain" />
            <div className="mt-2 flex justify-center gap-2 text-xs font-semibold">
              {i > 0 && <button type="button" className="text-naranja-700 hover:underline" onClick={() => set('imagenes', [im, ...p.imagenes.filter((x) => x !== im)])}>Hacer principal</button>}
              <button type="button" className="text-red-700 hover:underline" onClick={() => set('imagenes', p.imagenes.filter((x) => x !== im))}>Quitar</button>
            </div></li>))}</ul>
        <label className="btn-ghost mt-4 cursor-pointer">Subir fotos<input type="file" accept="image/*" multiple className="sr-only" onChange={subir} /></label>
        <label className="mt-4 flex gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-naranja" checked={p.imagenes_autorizadas} onChange={(e) => set('imagenes_autorizadas', e.target.checked)} /><span>Confirmo que tengo autorización para publicar estas fotografías.</span></label>
      </fieldset>
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-naranja" checked={p.activo} onChange={(e) => set('activo', e.target.checked)} /><span><strong>Visible en el sitio</strong><br />Desmárcalo para ocultar el producto sin borrarlo.</span></label>
        <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-naranja" checked={p.destacado} onChange={(e) => set('destacado', e.target.checked)} /><span><strong>Destacado en la portada</strong></span></label>
        <label className="flex gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-naranja" checked={p.ficha_autorizada} onChange={(e) => set('ficha_autorizada', e.target.checked)} /><span>Ficha técnica autorizada por el proveedor</span></label>
        <div><label className="label" htmlFor="fu">Fuente consultada (URL)</label><input id="fu" className="input" value={p.fuente_url} onChange={(e) => set('fuente_url', e.target.value)} /></div>
        <div><label className="label" htmlFor="st">Título SEO</label><input id="st" className="input" value={p.seo_titulo} onChange={(e) => set('seo_titulo', e.target.value)} /></div>
        <div><label className="label" htmlFor="sd">Descripción SEO</label><input id="sd" className="input" value={p.seo_descripcion} onChange={(e) => set('seo_descripcion', e.target.value)} /></div>
      </div>
      <div className="flex flex-wrap gap-3"><button className="btn-primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar producto'}</button>
        {id && <button type="button" onClick={eliminar} className="btn border border-red-300 text-red-700 hover:bg-red-50">Eliminar producto</button>}</div>
    </form>
  );
}
