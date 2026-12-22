/** Qué piezas de un montaje se salen de una pantalla estrecha, armado o descompuesto. La mesa sí puede salirse. */
import { cuaternion, girar, por, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Al levantarse del papel, el motor se acerca un 5 %. */
const DE_CERCA = 0.95;

function extremos(solido: Solido): readonly V3[] {
  const { en } = solido;
  if (solido.forma === 'hilo') return [en, solido.hasta];
  if (solido.forma === 'hoja')
    return solido.hoja.contorno.flatMap(([x, z]) => [
      suma(en, [x, 0, z]),
      suma(en, [x, solido.grosor ?? 0, z]),
    ]);
  if (!('mide' in solido)) return [en];
  const [ancho, alto, fondo] = solido.mide;
  const giro = cuaternion(solido.giro ?? [0, 0, 0]);
  return [-0.5, 0.5].flatMap((x) =>
    [0, 1].flatMap((y) => [-0.5, 0.5].map((z) => suma(en, girar([x * ancho, y * alto, z * fondo], giro)))),
  );
}

export function seSalen({ pose, solidos }: Montaje, despiece: 0 | 1): readonly string[] {
  const camara = camaraDe({ ...pose, distancia: pose.distancia * DE_CERCA }, { ancho: 4, alto: 3 });
  return solidos
    .filter(({ pieza }) => pieza !== undefined)
    .filter((solido) =>
      extremos(solido).some((punto) => {
        const { x, y } = proyectar(camara, suma(punto, por(solido.aparte ?? [0, 0, 0], despiece)));
        return Math.min(x, y) < 0 || Math.max(x, y) > 1;
      }),
    )
    .map(({ id }) => id);
}
