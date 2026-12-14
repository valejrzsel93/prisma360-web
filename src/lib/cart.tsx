'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Item = { producto_id: string; slug: string; nombre: string; sku?: string | null; cantidad: number; talla?: string };
type Ctx = {
  items: Item[]; count: number;
  add: (i: Item) => void; update: (id: string, talla: string | undefined, patch: Partial<Item>) => void;
  remove: (id: string, talla?: string) => void; clear: () => void;
};
const KEY = 'prisma360.cotizacion.v1';
const C = createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setItems(JSON.parse(raw)); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} }, [items, ready]);

  const add = useCallback((i: Item) => setItems((cur) => {
    const idx = cur.findIndex((x) => x.producto_id === i.producto_id && (x.talla ?? '') === (i.talla ?? ''));
    if (idx >= 0) { const n = [...cur]; n[idx] = { ...n[idx], cantidad: Math.min(1_000_000, n[idx].cantidad + i.cantidad) }; return n; }
    return [...cur, i];
  }), []);
  const update = useCallback((id: string, talla: string | undefined, patch: Partial<Item>) =>
    setItems((cur) => cur.map((x) => (x.producto_id === id && (x.talla ?? '') === (talla ?? '') ? { ...x, ...patch } : x))), []);
  const remove = useCallback((id: string, talla?: string) =>
    setItems((cur) => cur.filter((x) => !(x.producto_id === id && (x.talla ?? '') === (talla ?? '')))), []);
  const clear = useCallback(() => setItems([]), []);
  const value = useMemo(() => ({ items, count: items.length, add, update, remove, clear }), [items, add, update, remove, clear]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useCart() {
  const v = useContext(C);
  if (!v) throw new Error('useCart fuera de CartProvider');
  return v;
}
