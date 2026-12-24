/** Los datos entran en el algoritmo, y lo que marca el contador se apunta en su fila. */
import type { Suceso } from '#dominio/instrumentos/ins-contador-de-pasos/motor.ts';
import { cifra, pasos } from '#dominio/instrumentos/ins-contador-de-pasos/relato.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'contado') return [];
    const { algoritmo, fila } = suceso;
    return [
      { desde: 'entrada', hacia: 'algoritmo', que: `n = ${cifra(fila.n)}`, tramo: [0, 0.4] },
      {
        desde: 'algoritmo',
        hacia: `tabla/${fila.n}`,
        que: pasos(algoritmo, fila.pasos),
        tramo: [0.4, 1],
      },
    ];
  });
