/** Lo que se mueve entre el lienzo y la lista: lo que se guarda antes de pintar, y lo que vuelve al deshacer. */
import type { Suceso } from '#dominio/instrumentos/ins-historial-de-ordenes/historial.ts';
import { idDeOrden } from '#dominio/instrumentos/ins-historial-de-ordenes/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'pinta':
        return [
          { desde: 'lienzo', hacia: idDeOrden(suceso.orden.numero), que: `${suceso.orden.bytes} bytes` },
        ];
      case 'deshaz':
        return [{ desde: idDeOrden(suceso.orden.numero), hacia: 'lienzo', que: 'lo que había' }];
      case 'rehaz':
        return [{ desde: idDeOrden(suceso.orden.numero), hacia: 'lienzo', que: 'otra vez' }];
      case 'nada-que-deshacer':
      case 'nada-que-rehacer':
      case 'nada-que-hacer':
        return [];
    }
  });
