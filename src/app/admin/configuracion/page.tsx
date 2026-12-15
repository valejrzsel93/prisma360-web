'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useStaff } from '@/lib/admin';
import { supabaseBrowser } from '@/lib/supabase';

type Cfg = { clave: string; valor: unknown; descripcion: string | null };
const CONTACTO = ['email', 'telefono', 'whatsapp', 'direccion', 'horarios'] as const;
const REDES = ['instagram', 'linkedin', 'facebook'] as const;

export default function Configuracion() {
  const { perfil } = useStaff();
  const db = supabaseBrowser();
  const [cfg, setCfg] = useState<Record<string, Record<string, unknown>>>({});
  const [msg, setMsg] = useState('');
  const cargar = useCallback(async () => {
    const { data, error } = await db.from('configuracion').select('clave,valor,descripcion').like('clave', 'public.%');
    if (error) { setMsg(error.message); return; }
    setCfg(Object.fromEntries((data as Cfg[]).map((c) => [c.clave, (c.valor ?? {}) as Record<string, unknown>])));
  }, [db]);
  useEffect(() => { cargar(); }, [cargar]);
  async function guardar(clave: string, e: FormEvent<HTMLFormElement>, campos: readonly string[]) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const valor = { ...(cfg[clave] ?? {}), ...Object.fromEntries(campos.map((c) => [c, String(f.get(c) ?? '')])) };
    const { error } = await db.from('configuracion').upsert({ clave, valor, updated_at: new Date().toISOString() });
    setMsg(error ? error.message : 'Configuración guardada.'); cargar();
  }
  if (perfil.rol === 'editor') return <p>Tu rol (editor) no puede cambiar la configuración.</p>;
  const campo = (clave: string, c: string) => <div key={c}><label className="label" htmlFor={`${clave}-${c}`}>{c}</label><input id={`${clave}-${c}`} name={c} className="input" defaultValue={String(cfg[clave]?.[c] ?? '')} /></div>;
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-extrabold">Configuración del sitio</h1>
      {msg && <p role="status" className="rounded-lg bg-gris-100 p-3 text-sm">{msg}</p>}
      <form key={JSON.stringify(cfg['public.contacto'])} onSubmit={(e) => guardar('public.contacto', e, CONTACTO)} className="card grid gap-4 p-6 sm:grid-cols-2"><h2 className="font-bold sm:col-span-2">Datos de contacto</h2>{CONTACTO.map((c) => campo('public.contacto', c))}<button className="btn-primary sm:col-span-2">Guardar contacto</button></form>
      <form key={JSON.stringify(cfg['public.redes'])} onSubmit={(e) => guardar('public.redes', e, REDES)} className="card grid gap-4 p-6 sm:grid-cols-2"><h2 className="font-bold sm:col-span-2">Redes sociales</h2>{REDES.map((c) => campo('public.redes', c))}<button className="btn-primary sm:col-span-2">Guardar redes</button></form>
      <form key={JSON.stringify(cfg['public.fundador'])} onSubmit={(e) => guardar('public.fundador', e, ['declaracion', 'foto_url'])} className="card grid gap-4 p-6"><h2 className="font-bold">Fundador</h2>{['declaracion', 'foto_url'].map((c) => campo('public.fundador', c))}<button className="btn-primary">Guardar fundador</button></form>
      <p className="text-sm text-grafito/70">Nota: en esta versión los datos de contacto del encabezado y del pie de página están fijos en el diseño; estos valores se guardan para su uso posterior.</p>
    </div>
  );
}
