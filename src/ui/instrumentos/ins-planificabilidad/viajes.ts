/** El trabajo que llega: cae del reloj a la tarea justo cuando vence el plazo del anterior. */
import { idDeTarea } from '#dominio/instrumentos/ins-planificabilidad/piezas-de-la-historia.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { VUELO } from '../linea-de-tiempo/tiempo.ts';

export const viajes = ({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    const tarea = suceso.tipo === 'llega' ? estado.tareas[suceso.tarea] : undefined;
    if (suceso.tipo !== 'llega' || tarea === undefined) return [];
    return [
      {
        desde: 'reloj',
        hacia: `${idDeTarea(suceso.tarea)}/trabajo`,
        que: `${tarea.computo} ms`,
        tramo: [1 - VUELO, 1],
      },
    ];
  });
