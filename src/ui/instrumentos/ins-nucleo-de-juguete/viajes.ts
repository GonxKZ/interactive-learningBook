/** Lo que se mueve en un ciclo: el resultado que esperaba la siguiente de la cadena y la que se va a su unidad. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { idDeInstruccion, idDeUnidad, registroDe } from './geometria.ts';

export function viajes({
  sucesos,
  estado: { programa, instrucciones },
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso) => {
    if (suceso.tipo !== 'ciclo') return [];
    const resultados = suceso.acaban.flatMap((lugar) =>
      programa.flatMap(({ usa }, otra): readonly Viaje[] =>
        usa.includes(lugar) && instrucciones[otra]?.fase !== 'fuera'
          ? [
              {
                desde: idDeInstruccion(lugar),
                hacia: idDeInstruccion(otra),
                que: registroDe(programa[lugar]?.texto ?? ''),
                tramo: [0, 0.5],
              },
            ]
          : [],
      ),
    );
    const aSuUnidad = suceso.empiezan.flatMap((lugar): readonly Viaje[] => {
      const clase = programa[lugar]?.clase;
      return clase === undefined
        ? []
        : [
            {
              desde: idDeInstruccion(lugar),
              hacia: idDeUnidad(clase),
              que: String(lugar + 1),
              tramo: [0.45, 1],
            },
          ];
    });
    return [...resultados, ...aSuUnidad];
  });
}
