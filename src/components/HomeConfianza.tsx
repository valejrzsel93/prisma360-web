import { ConfianzaContadores } from './ConfianzaContadores';

const ANIO_INICIO = 2018;

/** Indicadores de confianza: productos reales del catálogo, empresas (10+) y años de trayectoria (se actualizan solos cada año). */
export function HomeConfianza({ productos }: { productos: number }) {
  const anios = Math.max(0, new Date().getFullYear() - ANIO_INICIO);
  return (
    <section className="bg-grafito text-white" aria-labelledby="confianza-h">
      <div className="container-p section text-center">
        <h2 id="confianza-h" className="mx-auto max-w-2xl text-3xl font-extrabold">La confianza de nuestros clientes nos impulsa a seguir creciendo.</h2>
        <ConfianzaContadores productos={productos} anios={anios} />
      </div>
    </section>
  );
}
