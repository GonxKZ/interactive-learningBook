/** Lo que se mueve: los bytes, de una capa a la que lleva dentro. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-cadena-de-decoradores/cadena.ts';
import { cuantos, quienEs } from '#dominio/instrumentos/ins-cadena-de-decoradores/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const bytes = (cuenta: number): string => cuantos(cuenta, 'byte', 'bytes');

export const viajes = ({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'pasa':
        return suceso.cual === 0
          ? [{ desde: 'entrada', hacia: quienEs(estado, 0), que: bytes(suceso.llegan.length) }]
          : [];
      case 'cierra':
      case 'disco':
      case 'disco-cerrado':
      case 'nada':
        return [];
    }
  });
