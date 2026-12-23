/**
 * Lo que se le pide a cualquier montaje antes de verlo dibujado: que quepa en su marco, armado y descompuesto, que
 * ningún hilo se quede suelto al levantar una pieza y que cada letrero quepa en la suya.
 */
import { anchoDeLetra, camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type ConCuerpo = Solido & { readonly mide: V3 };
const tieneCuerpo = (uno: Solido): uno is ConCuerpo => 'mide' in uno;

const esquinas = ({
  en: [x, y, z],
  mide: [ancho, alto, fondo],
  aparte = [0, 0, 0],
}: ConCuerpo): readonly V3[] =>
  [0, 1].flatMap((despiece) =>
    [-0.5, 0.5].flatMap((i) =>
      [0, 1].flatMap((j) =>
        [-0.5, 0.5].map((k): V3 => [
          x + i * ancho + despiece * aparte[0],
          y + j * alto + despiece * aparte[1],
          z + k * fondo + despiece * aparte[2],
        ]),
      ),
    ),
  );

/** Lo que se sale de una hoja de cuatro por tres, o queda pegado al borde. */
export function seSalen({ pose, solidos }: Montaje): readonly string[] {
  const camara = camaraDe(pose, { ancho: 4, alto: 3 });
  return solidos
    .filter(tieneCuerpo)
    .filter((uno) =>
      esquinas(uno).some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return Math.min(x, y) < 0.03 || Math.max(x, y) > 0.97;
      }),
    )
    .map(({ id }) => id);
}

const estaSobre = ([x, y, z]: V3, { en, mide }: ConCuerpo): boolean =>
  Math.abs(x - en[0]) <= mide[0] / 2 &&
  Math.abs(z - en[2]) <= mide[2] / 2 &&
  Math.abs(y - en[1] - mide[1]) < 0.01;

/** Los extremos de hilo que no se apoyan en nada, o que se apoyan en algo que se levanta y los deja en el aire. */
export function hilosSueltos({ solidos }: Montaje): readonly string[] {
  const cuerpos = solidos.filter(tieneCuerpo);
  const quietos = cuerpos.filter(({ aparte }) => aparte === undefined);
  const seLevantan = cuerpos.filter(({ aparte }) => aparte !== undefined);
  const estaSuelto = (punta: V3): boolean =>
    !quietos.some((uno) => estaSobre(punta, uno)) ||
    seLevantan.some((uno) => estaSobre([punta[0], uno.en[1] + uno.mide[1], punta[2]], uno));
  return solidos.flatMap((uno) =>
    uno.forma === 'hilo' && (estaSuelto(uno.en) || estaSuelto(uno.hasta)) ? [uno.id] : [],
  );
}

/** Los letreros que se salen por un lado, por delante o por detrás de la pieza en la que van impresos. */
export const letrerosQueNoCaben = ({ solidos }: Montaje): readonly string[] =>
  solidos
    .filter(tieneCuerpo)
    .flatMap(({ id, mide, impresos = [] }) =>
      impresos.flatMap(({ texto, en, cuerpo }) =>
        2 * Math.abs(en[0]) + anchoDeLetra(texto, cuerpo) > mide[0] || 2 * Math.abs(en[1]) + cuerpo > mide[2]
          ? [`${id}: ${texto}`]
          : [],
      ),
    );
