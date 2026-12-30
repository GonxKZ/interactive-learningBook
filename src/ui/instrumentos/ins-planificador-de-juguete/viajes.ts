/** El trabajo que le toca a una tarea: cae del reloj a su montón de pendientes. */
import { idDeTarea } from '#dominio/instrumentos/ins-planificador-de-juguete/piezas-de-la-historia.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { VUELO } from '../linea-de-tiempo/tiempo.ts';

export const viajes = ({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Pick<Estado, 'tareas'>;
}): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'despierta' && suceso.tipo !== 'le-toca' && suceso.tipo !== 'se-acumula') return [];
    const { tarea } = suceso.quien;
    const trabajo = estado.tareas[tarea]?.ritmo?.trabajo;
    return trabajo === undefined
      ? []
      : [
          {
            desde: 'reloj',
            hacia: `${idDeTarea(tarea)}/vencidas`,
            que: `${trabajo} ms`,
            tramo: [1 - VUELO, 1],
          },
        ];
  });
