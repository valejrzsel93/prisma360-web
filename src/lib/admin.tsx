'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { Session } from '@supabase/supabase-js';
import { supabaseBrowser } from './supabase';

export type Perfil = { user_id: string; nombre: string; rol: 'admin' | 'comercial' | 'editor'; activo: boolean };
type Ctx = { session: Session; perfil: Perfil };
const C = createContext<Ctx | null>(null);
export const useStaff = () => { const v = useContext(C); if (!v) throw new Error('useStaff fuera del panel'); return v; };

/** Protege el panel: exige sesión de Supabase Auth y un perfil activo en admin_profiles (las reglas RLS lo vuelven a exigir en la base de datos). */
export function StaffGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ctx, setCtx] = useState<Ctx | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'sin-permiso'>('cargando');
  useEffect(() => {
    const db = supabaseBrowser();
    let vivo = true;
    (async () => {
      const { data } = await db.auth.getSession();
      if (!data.session) { router.replace('/admin/login'); return; }
      const { data: perfil } = await db.from('admin_profiles').select('user_id,nombre,rol,activo').eq('user_id', data.session.user.id).maybeSingle();
      if (!vivo) return;
      if (!perfil || !perfil.activo) { setEstado('sin-permiso'); return; }
      setCtx({ session: data.session, perfil: perfil as Perfil });
    })();
    const { data: sub } = db.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') router.replace('/admin/login'); });
    return () => { vivo = false; sub.subscription.unsubscribe(); };
  }, [router]);
  if (estado === 'sin-permiso') return (
    <div className="container-p section"><p className="font-bold">Tu cuenta no tiene permiso para usar el panel.</p>
      <button className="btn-ghost mt-4" onClick={() => supabaseBrowser().auth.signOut()}>Cerrar sesión</button></div>
  );
  if (!ctx) return <div className="container-p section"><p role="status" className="text-grafito/70">Verificando sesión…</p></div>;
  return <C.Provider value={ctx}>{children}</C.Provider>;
}

export const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export function descargarCSV(nombre: string, filas: Record<string, unknown>[]) {
  if (!filas.length) return;
  const cols = Object.keys(filas[0]);
  const esc = (v: unknown) => { const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '﻿' + [cols.join(','), ...filas.map((f) => cols.map((c) => esc(f[c])).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = nombre; a.click(); URL.revokeObjectURL(a.href);
}

/** Lee un CSV simple (comas o punto y coma, comillas dobles). */
export function parseCSV(texto: string): Record<string, string>[] {
  const t = texto.replace(/^﻿/, '');
  const sep = (t.split('\n')[0].match(/;/g)?.length ?? 0) > (t.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const filas: string[][] = []; let cur = ['']; let q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cur[cur.length - 1] += '"'; i++; } else q = false; } else cur[cur.length - 1] += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) cur.push('');
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; filas.push(cur); cur = ['']; }
    else cur[cur.length - 1] += ch;
  }
  if (cur.length > 1 || cur[0] !== '') filas.push(cur);
  const [head, ...rest] = filas;
  return rest.filter((r) => r.some((c) => c.trim())).map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}
