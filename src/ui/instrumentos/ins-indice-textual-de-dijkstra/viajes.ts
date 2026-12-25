/** Lo que se mueve en un paso. Las personas entran por su pie; lo que se escribe es `n`. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/motor.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

const cuenta = ({ vistos }: Estado): number => vistos.at(-1)?.variables.n ?? 0;

export const viajes = ({
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] =>
  cuenta(anterior) === cuenta(estado)
    ? []
    : [{ desde: 'programa', hacia: 'variables', que: String(cuenta(estado)) }];
