/**
 * Las cámaras de un caso contado con otros números. Puede tener más pasos o menos que en el libro, y calcularlas cuesta
 * demasiado para hacerlo en la página: se usan las que ya vienen hechas para los números del libro.
 */
import type { PasoDeRecorrido } from '../anatomia/anatomia.ts';
import type { Parada } from './recorrido.ts';

/**
 * La primera vez que se habla de una pieza se mira desde donde se miraba la primera vez en el libro, y así con las demás.
 * Si se vuelve a ella más veces que en el libro, desde donde se miró la última.
 *
 * @param delLibro Las paradas del caso con los números del libro.
 * @param sueltas Las de cada pieza al tocarla, por si con estos números se habla de una que en el libro no salía.
 */
export function paradasCon(
  pasos: readonly PasoDeRecorrido[],
  delLibro: readonly Parada[],
  sueltas: readonly Parada[],
): readonly Parada[] {
  const veces = new Map<string, number>();
  return pasos.map(({ pieza }) => {
    const suyas = delLibro.filter((una) => una.pieza === pieza);
    const van = veces.get(pieza) ?? 0;
    veces.set(pieza, van + 1);
    const parada = suyas[van] ?? suyas.at(-1) ?? sueltas.find((una) => una.pieza === pieza);
    if (parada === undefined) throw new RangeError(`No se sabe desde dónde se mira «${pieza}»`);
    return parada;
  });
}
