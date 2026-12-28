/** Las direcciones y las letras que se escriben, desde el puntero por el que se llega. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-tabla-de-calificacion/estado.ts';
import { nombreDe } from '#dominio/instrumentos/ins-tabla-de-calificacion/memoria.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

export function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'ejecutada') return [];
    switch (suceso.cual) {
      case 'convertir':
        return [{ desde: 'p', hacia: 'q', que: '&p' }];
      case 'mover-p':
        return [{ desde: 'q', hacia: 'p', que: `&${nombreDe('otra', suceso.a)}` }];
      case 'escribir-por-q':
        return [
          { desde: 'q', hacia: 'p', que: 'X', tramo: [0, 0.5] },
          { desde: 'p', hacia: anterior.p, que: 'X', tramo: [0.5, 1] },
        ];
      case 'escribir-por-p':
        return [{ desde: 'p', hacia: anterior.p, que: 'X' }];
    }
  });
}
