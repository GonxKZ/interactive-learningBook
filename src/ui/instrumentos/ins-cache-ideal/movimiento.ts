/** Lo que se mueve de un paso a otro: las líneas que cada matriz ha tenido que mandar a la caché. */
import type { Suceso } from '#dominio/instrumentos/ins-cache-ideal/motor.ts';
import { lineas } from '#dominio/instrumentos/ins-cache-ideal/narracion.ts';
import { MATRICES } from '#dominio/instrumentos/ins-cache-ideal/producto.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso) =>
    suceso.tipo === 'tramo'
      ? MATRICES.filter((cual) => suceso.nuevas[cual] > 0).map((cual) => ({
          desde: cual,
          hacia: 'cache',
          que: lineas(suceso.nuevas[cual]),
        }))
      : [],
  );
