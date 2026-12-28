/** Cada cosa va de la línea que la consigue a su sitio, y de ahí a la línea que la devuelve. */
import { RECURSOS } from '#dominio/instrumentos/ins-caminos-de-salida/estado.ts';
import type { Recurso, Suceso } from '#dominio/instrumentos/ins-caminos-de-salida/estado.ts';
import { idDeRenglon } from '#dominio/instrumentos/ins-caminos-de-salida/textos.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

export const NOMBRES: Readonly<Record<Recurso, string>> = {
  cerrojo: 'cerrojo',
  bufer: 'búfer',
  archivo: 'archivo',
};

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'devuelto') {
      const { cual } = suceso;
      return [{ desde: cual, hacia: idDeRenglon(`devolver-${cual}`), que: NOMBRES[cual] }];
    }
    if (suceso.tipo !== 'llamada' || suceso.va === 'mal') return [];
    const suyo = RECURSOS.find((uno) => uno === suceso.cual);
    return suyo === undefined ? [] : [{ desde: idDeRenglon(suyo), hacia: suyo, que: NOMBRES[suyo] }];
  });
