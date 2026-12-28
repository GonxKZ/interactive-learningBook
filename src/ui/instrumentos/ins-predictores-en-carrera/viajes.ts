/** Lo que acaban de hacer los saltos entra en la historia. */
import type { Suceso } from '#dominio/instrumentos/ins-predictores-en-carrera/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajesDe = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso) =>
    suceso.tipo === 'corren'
      ? [
          {
            desde: 'tira',
            hacia: 'historia',
            que: suceso.saltos.map(({ tomado }) => (tomado ? 'S' : 'N')).join(''),
          },
        ]
      : [],
  );
