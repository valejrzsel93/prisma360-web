import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

/** Cliente de solo lectura para el servidor (datos públicos protegidos por RLS). Cachea 60 s y se invalida con la etiqueta "catalogo". */
export function supabaseServer(): SupabaseClient {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 60, tags: ['catalogo'] } } as RequestInit),
    },
  });
}

/** Lectura sin caché: se usa para no devolver 404 a un producto recién creado que aún no está en la caché de 60 s. */
export function supabaseFresh(): SupabaseClient {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  });
}

let browserClient: SupabaseClient | null = null;
/** Cliente del navegador: cotizador (RPC pública) y panel de administración (sesión de Supabase Auth). */
export function supabaseBrowser(): SupabaseClient {
  if (!browserClient) browserClient = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  return browserClient;
}

export const SUPABASE_URL = url;
