/** Las que empiezan en este ciclo van de su sitio en el programa a la unidad que las hace. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { idDeInstruccion, idDeUnidad } from './geometria.ts';

export function viajes({
  sucesos,
  estado: { programa },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso) =>
    suceso.tipo !== 'ciclo'
      ? []
      : suceso.empiezan.flatMap((lugar): readonly Viaje[] => {
          const clase = programa[lugar]?.clase;
          if (clase === undefined) return [];
          return [{ desde: idDeInstruccion(lugar), hacia: idDeUnidad(clase), que: String(lugar + 1) }];
        }),
  );
}
