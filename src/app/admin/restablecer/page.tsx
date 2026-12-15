'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

/** Crear o cambiar la contraseña: se llega desde el enlace del correo de recuperación (o con sesión iniciada). */
export default function Restablecer() {
  const router = useRouter();
  const db = supabaseBrowser();
  const [listo, setListo] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setListo(Boolean(data.session)));
    const { data: sub } = db.auth.onAuthStateChange((_e, s) => setListo(Boolean(s)));
    return () => sub.subscription.unsubscribe();
  }, [db]);
  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const p = String(f.get('p1'));
    if (p.length < 10) { setMsg('Usa al menos 10 caracteres.'); return; }
    if (p !== String(f.get('p2'))) { setMsg('Las contraseñas no coinciden.'); return; }
    const { error } = await db.auth.updateUser({ password: p });
    if (error) setMsg(error.message); else router.replace('/admin/cotizaciones');
  }
  return (
    <div className="container-p section max-w-md">
      <h1 className="text-3xl font-extrabold">Nueva contraseña</h1>
      {!listo ? <p className="mt-4 text-sm text-grafito/70">Abre este enlace desde el correo de recuperación, o <a className="text-naranja-700 underline" href="/admin/login">inicia sesión</a>.</p> : (
        <form onSubmit={guardar} className="card mt-6 space-y-4 p-6">
          <div><label className="label" htmlFor="p1">Nueva contraseña</label><input id="p1" name="p1" type="password" minLength={10} required autoComplete="new-password" className="input" /></div>
          <div><label className="label" htmlFor="p2">Repite la contraseña</label><input id="p2" name="p2" type="password" minLength={10} required autoComplete="new-password" className="input" /></div>
          {msg && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{msg}</p>}
          <button className="btn-primary w-full">Guardar contraseña</button>
        </form>)}
    </div>
  );
}
