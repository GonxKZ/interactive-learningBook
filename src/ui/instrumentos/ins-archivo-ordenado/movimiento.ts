/** Lo que se mueve de un paso a otro, y lo que puede meter el lector por su cuenta. */
import { clavesDe, MAYOR, meter } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { idDeTrozo } from './geometria.ts';

/** Las claves que han acabado en otro trozo. Las que se corren dentro del suyo no viajan. */
export const viajes = ({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] =>
  anterior.casillas.flatMap((clave, donde) => {
    const ahora = clave === null ? -1 : estado.casillas.indexOf(clave);
    if (clave === null || ahora < 0) return [];
    const [desde, hacia] = [idDeTrozo(donde), idDeTrozo(ahora)];
    return desde === hacia ? [] : [{ desde, hacia, que: `${clave}` }];
  });

/** Una por delante de todas, otra por detrás y vaciarlo. Las demás se escriben. */
export function accionesDelLector(estado: Estado): readonly Accion[] {
  const claves = clavesDe(estado.casillas);
  const [primera, ultima] = [claves[0], claves.at(-1)];
  if (primera === undefined || ultima === undefined) return [];
  return [
    ...[primera - 1, ultima + 1]
      .filter((clave) => clave >= 0 && clave <= MAYOR && meter(estado, clave).entra)
      .map((clave): Accion => ({ tipo: 'meter', clave })),
    { tipo: 'vaciar' },
  ];
}
