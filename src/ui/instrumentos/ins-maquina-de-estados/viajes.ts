/** Lo que se mueve: el estado que se crea, el punto que se añade y el trazo que se apunta. */
import type { Suceso } from '#dominio/instrumentos/ins-maquina-de-estados/raton.ts';
import { cuantos, idDeSituacion } from '#dominio/instrumentos/ins-maquina-de-estados/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap(({ que, de, a, en, apuntado, cambian }): readonly Viaje[] => [
    ...(de === a ? [] : [{ desde: idDeSituacion(de), hacia: idDeSituacion(a), que }]),
    ...(que === 'mueve' && cambian.includes('raton')
      ? [{ desde: 'lienzo', hacia: 'raton', que: `${en.x}, ${en.y}` }]
      : []),
    ...(apuntado === null
      ? []
      : [{ desde: 'raton', hacia: 'lienzo', que: cuantos(apuntado, 'punto', 'puntos') }]),
  ]);
