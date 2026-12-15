'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProductoForm } from '@/components/admin/ProductoForm';

function Inner() {
  const id = useSearchParams().get('id');
  return id ? <ProductoForm id={id} key={id} /> : <p>Falta el identificador del producto.</p>;
}
export default function Editar() { return <Suspense fallback={<p>Cargando…</p>}><Inner /></Suspense>; }
