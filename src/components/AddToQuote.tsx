'use client';
import { useState } from 'react';
import { useCart } from '@/lib/cart';

type P = { id: string; slug: string; nombre: string; sku?: string | null };

/** Botón "Solicitar cotización" de una tarjeta o de una ficha (con cantidad y talla opcionales). */
export function AddToQuote({ producto, conOpciones = false }: { producto: P; conOpciones?: boolean }) {
  const { add } = useCart();
  const [cantidad, setCantidad] = useState(1);
  const [talla, setTalla] = useState('');
  const [msg, setMsg] = useState('');
  const agregar = () => {
    const n = Math.min(1_000_000, Math.max(1, Math.floor(Number(cantidad) || 1)));
    add({ producto_id: producto.id, slug: producto.slug, nombre: producto.nombre, sku: producto.sku, cantidad: n, talla: talla.trim() || undefined });
    setMsg('Producto agregado a tu lista de cotización.');
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {conOpciones && (
        <>
          <label className="flex items-center gap-2 text-sm">Cantidad
            <input type="number" min={1} max={1000000} className="input !w-24 !py-2" value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} />
          </label>
          <label className="flex items-center gap-2 text-sm">Talla (opcional)
            <input maxLength={40} placeholder="Ej.: 42" className="input !w-28 !py-2" value={talla} onChange={(e) => setTalla(e.target.value)} />
          </label>
        </>
      )}
      <button type="button" className="btn-primary" onClick={agregar}>Solicitar cotización</button>
      <span aria-live="polite" className={msg ? 'basis-full text-sm font-semibold text-naranja-700' : 'sr-only'}>{msg}</span>
    </div>
  );
}
