/** Lo que se mueve de un paso a otro: cada línea nueva llega entera. */
import { LINEA } from '#dominio/instrumentos/ins-lineas-por-disposicion/disposicion.ts';
import type { Suceso } from '#dominio/instrumentos/ins-lineas-por-disposicion/motor.ts';
import { idDeLinea } from '#dominio/instrumentos/ins-lineas-por-disposicion/narracion.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso) =>
    suceso.tipo === 'tratada'
      ? suceso.nuevas.map((linea) => ({ desde: idDeLinea(linea), hacia: 'cuenta', que: `${LINEA} bytes` }))
      : [],
  );
