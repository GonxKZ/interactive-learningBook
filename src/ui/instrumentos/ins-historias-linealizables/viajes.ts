/** Lo que se mueve: una operación a su sitio en el orden, o de vuelta, y lo que hay en la copia si no cuadra. */
import type { Suceso } from '#dominio/instrumentos/ins-historias-linealizables/busqueda.ts';
import { corta } from '#dominio/instrumentos/ins-historias-linealizables/historia.ts';
import { idDeOperacion } from '#dominio/instrumentos/ins-historias-linealizables/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'puesta':
        return [{ desde: idDeOperacion(suceso.cual), hacia: 'orden', que: corta(suceso.operacion) }];
      case 'atras':
        return [{ desde: 'orden', hacia: idDeOperacion(suceso.cual), que: corta(suceso.operacion) }];
      case 'no-cuadra':
        return [
          {
            desde: 'copia',
            hacia: idDeOperacion(suceso.cual),
            que: `${suceso.operacion.dato} = ${suceso.hay}`,
          },
        ];
      case 'ya-se-sabe':
      case 'hay-orden':
      case 'no-hay':
      case 'va-detras':
      case 'no-procede':
        return [];
    }
  });
