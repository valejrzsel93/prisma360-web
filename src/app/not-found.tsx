import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-p section text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-2 text-4xl font-extrabold">No encontramos esta página</h1>
      <p className="mx-auto mt-3 max-w-xl text-grafito/70">Puede que el enlace haya cambiado o que el producto ya no esté disponible.</p>
      <div className="mt-8 flex justify-center gap-3"><Link className="btn-primary" href="/catalogo">Ver catálogo</Link><Link className="btn-ghost" href="/">Ir al inicio</Link></div>
    </div>
  );
}
