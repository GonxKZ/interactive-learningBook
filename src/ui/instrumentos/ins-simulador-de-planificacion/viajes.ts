/** Quién se mueve en cada paso: el que va a correr entra en el procesador, y el que llega o vuelve entra en la cola. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import { idDe, idDeTramo, trozosDe } from '#dominio/instrumentos/ins-simulador-de-planificacion/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { parteDe, VUELO } from '../linea-de-tiempo/tiempo.ts';

export function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'corre': {
        const { quien, desde } = suceso;
        // El trozo puede haber empezado antes, si sigue el mismo.
        const suyo = trozosDe(estado).find((trozo) => trozo.desde <= desde && desde < trozo.hasta);
        return suyo === undefined
          ? []
          : [{ desde: idDe({ nombre: quien }), hacia: idDeTramo(suyo), que: quien, tramo: [0, VUELO] }];
      }
      case 'llega':
      case 'vuelve': {
        const ficha = idDe({ nombre: suceso.quien });
        const sale = parteDe(suceso.cuando, anterior.ahora, estado.ahora);
        return [{ desde: ficha, hacia: ficha, que: suceso.quien, tramo: [sale, sale + VUELO] }];
      }
      case 'parado':
      case 'impulso':
      case 'no-le-toca':
        return [];
    }
  });
}
