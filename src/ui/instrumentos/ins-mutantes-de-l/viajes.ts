/** Cada prueba le lleva su número a los mutantes que mata, de izquierda a derecha. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-mutantes-de-l/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Qué parte del paso tarda en llegar cada uno. Lo demás es lo que esperan unos a otros. */
const TARDA = 0.6;

export function viajesDe({
  sucesos,
  estado: { muertos, pasadas },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Pick<Estado, 'muertos' | 'pasadas'>;
}): readonly Viaje[] {
  if (!sucesos.some(({ tipo }) => tipo === 'pasada')) return [];
  const numero = pasadas.length;
  const que = pasadas.at(-1)?.argumentos.join(', ') ?? '';
  const suyos = muertos.flatMap((prueba, lugar) => (prueba === numero ? [lugar + 1] : []));
  return suyos.map((mutante, i) => {
    const sale = suyos.length < 2 ? 0 : (i / (suyos.length - 1)) * (1 - TARDA);
    return { desde: 'pruebas', hacia: `mutantes/${mutante}`, que, tramo: [sale, Math.min(1, sale + TARDA)] };
  });
}
