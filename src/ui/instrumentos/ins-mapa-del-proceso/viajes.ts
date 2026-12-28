/** Qué datos se mueven en cada paso: los bytes de un archivo que van a su región y los permisos que cambian. */
import { mapaDelProceso } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import { kib } from '#dominio/instrumentos/ins-mapa-del-proceso/nombres.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

interface Paso {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}

export function viajesDe({ sucesos, anterior, estado }: Paso): readonly Viaje[] {
  const { examinar } = mapaDelProceso.motor;
  return sucesos.flatMap((suceso) => {
    if (suceso.tipo !== 'paso') return [];
    const nuevas = suceso.regiones.filter(({ id }) => examinar(anterior, id) === null);
    return nuevas.flatMap((region): readonly Viaje[] => {
      if (examinar(estado, region.id) === null) return [];
      // `mprotect` no trae nada de fuera: parte una región y le deja a un trozo otros permisos.
      const partida = anterior.regiones.find(
        ({ desde, hasta }) => desde <= region.desde && hasta >= region.hasta,
      );
      if (suceso.paso.startsWith('cerrar-'))
        return partida === undefined ? [] : [{ desde: partida.id, hacia: region.id, que: region.permisos }];
      const archivo = examinar(estado, region.id)?.relaciones[0]?.hacia;
      return archivo === undefined ? [] : [{ desde: archivo, hacia: region.id, que: kib(region) }];
    });
  });
}
