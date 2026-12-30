/**
 * Lo que no hace falta grabar: lo que está encerrado en otra cosa, las copias tan pequeñas que serían una mancha y lo que
 * dejaría una mota de tinta.
 */
import { largo, resta } from '../montaje/algebra.ts';
import type { Solido, V3 } from '../montaje/montaje.ts';

interface Caja {
  readonly desde: V3;
  readonly hasta: V3;
}

/** Por debajo de estos puntos entre copia y copia, lo que se dibuja es la superficie que forman. */
const SE_DISTINGUEN = 2.2;

/** La caja que ocupa un sólido con todas sus copias. `null` si no se sabe con una cuenta sencilla. */
function cajaDe(solido: Solido): Caja | null {
  if (solido.giro !== undefined || !('mide' in solido)) return null;
  const { en, mide, copias } = solido;
  const ultima = [0, 1, 2].map((k) => ((copias?.cuantas[k] ?? 1) - 1) * (copias?.paso[k] ?? 0));
  const [dx = 0, dy = 0, dz = 0] = ultima;
  return {
    desde: [
      en[0] - mide[0] / 2 + Math.min(0, dx),
      en[1] + Math.min(0, dy),
      en[2] - mide[2] / 2 + Math.min(0, dz),
    ],
    hasta: [
      en[0] + mide[0] / 2 + Math.max(0, dx),
      en[1] + mide[1] + Math.max(0, dy),
      en[2] + mide[2] / 2 + Math.max(0, dz),
    ],
  };
}

const HOLGURA = 1e-6;
const contiene = (fuera: Caja, dentro: Caja): boolean =>
  fuera.desde[0] <= dentro.desde[0] + HOLGURA &&
  fuera.desde[1] <= dentro.desde[1] + HOLGURA &&
  fuera.desde[2] <= dentro.desde[2] + HOLGURA &&
  fuera.hasta[0] >= dentro.hasta[0] - HOLGURA &&
  fuera.hasta[1] >= dentro.hasta[1] - HOLGURA &&
  fuera.hasta[2] >= dentro.hasta[2] - HOLGURA;

/** Muchas copias pegadas, en un solo sólido. */
function juntar(solido: Solido, puntosPorUnidad: (en: V3) => number): Solido {
  const { copias } = solido;
  if (copias === undefined || solido.forma !== 'caja' || copias.luces !== undefined) return solido;
  const pasos = [0, 1, 2]
    .filter((k) => (copias.cuantas[k] ?? 1) > 1)
    .map((k) => Math.abs(copias.paso[k] ?? 0));
  if (pasos.length === 0 || Math.max(...pasos) * puntosPorUnidad(solido.en) >= SE_DISTINGUEN) return solido;
  const caja = cajaDe(solido);
  if (caja === null) return solido;
  const { desde, hasta } = caja;
  const { copias: _, ...resto } = solido;
  return {
    ...resto,
    forma: 'caja',
    en: [(desde[0] + hasta[0]) / 2, desde[1], (desde[2] + hasta[2]) / 2],
    mide: [hasta[0] - desde[0], hasta[1] - desde[1], hasta[2] - desde[2]],
  };
}

export function sinLoTapado(
  solidos: readonly Solido[],
  puntosPorUnidad: (en: V3) => number,
): readonly Solido[] {
  const cajas = solidos.map(cajaDe);
  const tapan = solidos.flatMap((solido, i) => {
    const caja = cajas[i];
    const maciza = solido.forma === 'caja' && solido.copias === undefined && solido.material !== 'vidrio';
    return maciza && caja !== null && caja !== undefined ? [{ i, caja }] : [];
  });
  return solidos.flatMap((solido, i) => {
    const caja = cajas[i] ?? null;
    // De dos iguales en el mismo sitio queda la primera.
    const tapado =
      caja !== null &&
      tapan.some(
        (otra) => otra.i !== i && contiene(otra.caja, caja) && (otra.i < i || !contiene(caja, otra.caja)),
      );
    return tapado ? [] : [juntar(solido, puntosPorUnidad)];
  });
}

/** En puntos. Una flecha recogida mide la décima parte. */
export const DEJA_UNA_MOTA = 0.5;

/** Lo que ocupa hacia donde más ocupa. Lo que está hecho de muchas cosas pequeñas se ve aunque cada una no se vea. */
function loQueMide(solido: Solido): number {
  if (solido.copias !== undefined || solido.forma === 'nube' || solido.forma === 'hoja') return Infinity;
  if (solido.forma !== 'hilo') return Math.max(...solido.mide);
  const { en, hasta, radio, arco = 0 } = solido;
  return Math.max(largo(resta(hasta, en)), Math.abs(arco), 2 * radio);
}

/** Sin lo que no llega a medio punto. Lo que un dibujo recoge o guarda lo encoge casi del todo, pero sigue estando. */
export const sinMotas = (
  solidos: readonly Solido[],
  puntosPorUnidad: (en: V3) => number,
): readonly Solido[] =>
  solidos.filter((solido) => loQueMide(solido) * puntosPorUnidad(solido.en) >= DEJA_UNA_MOTA);
