import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { enviarNotificacion, MAX_INTENTOS } from '@/lib/notificar';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Reintenta los avisos pendientes de las últimas 24 h. Lo invoca la función programada de Netlify con la cabecera x-cron-secret. */
export async function POST(req: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.get('x-cron-secret') !== secreto) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!llave) return NextResponse.json({ error: 'Falta SUPABASE_SERVICE_ROLE_KEY' }, { status: 500 });
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, llave, { auth: { persistSession: false, autoRefreshToken: false } });
  const desde = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data } = await db.from('notificaciones').select('id').eq('estado', 'pendiente').lt('intentos', MAX_INTENTOS).gte('created_at', desde).limit(50);
  const resultado: Record<string, number> = {};
  for (const n of data ?? []) { const r = await enviarNotificacion(db, n.id); resultado[r] = (resultado[r] ?? 0) + 1; }
  return NextResponse.json({ procesadas: data?.length ?? 0, resultado });
}
