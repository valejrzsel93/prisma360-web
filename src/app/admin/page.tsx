'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function AdminIndex() {
  const router = useRouter();
  useEffect(() => { router.replace('/admin/cotizaciones'); }, [router]);
  return <p className="container-p section text-grafito/70">Cargando…</p>;
}
