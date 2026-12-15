'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { supabaseBrowser } from '@/lib/supabase';

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  async function olvide() {
    const email = (document.getElementById('email') as HTMLInputElement).value.trim();
    if (!email) { setError('Escribe tu correo y vuelve a pulsar «¿Olvidaste tu contraseña?».'); return; }
    const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/restablecer` });
    setError(error ? 'No se pudo enviar el correo. Inténtalo en unos minutos.' : 'Si el correo está registrado, te enviamos un enlace para crear una nueva contraseña.');
  }
  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setCargando(true); setError('');
    const f = new FormData(e.currentTarget);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) });
    setCargando(false);
    if (error) { setError('Correo o contraseña incorrectos.'); return; }
    router.replace('/admin/cotizaciones');
  }
  return (
    <div className="container-p section max-w-md">
      <p className="eyebrow">Acceso restringido</p>
      <h1 className="mt-2 text-3xl font-extrabold">Panel de administración</h1>
      <form onSubmit={entrar} className="card mt-6 space-y-4 p-6">
        <div><label className="label" htmlFor="email">Correo</label><input id="email" name="email" type="email" required autoComplete="email" className="input" /></div>
        <div><label className="label" htmlFor="password">Contraseña</label><input id="password" name="password" type="password" required autoComplete="current-password" className="input" /></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full" disabled={cargando}>{cargando ? 'Ingresando…' : 'Ingresar'}</button>
        <button type="button" onClick={olvide} className="w-full text-center text-sm font-semibold text-naranja-700 hover:underline">¿Olvidaste tu contraseña?</button>
      </form>
    </div>
  );
}
