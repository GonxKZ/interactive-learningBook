/** Qué datos se mueven en cada paso: el sitio en el que empieza un hueco va de una lista a otra. */
import { paginasDe } from '#dominio/instrumentos/ins-sistema-buddy/buddy.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import { empiezaEn, idDeBloque } from '#dominio/instrumentos/ins-sistema-buddy/palabras.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

function alPasar(suceso: Suceso): readonly Viaje[] {
  switch (suceso.tipo) {
    case 'elige': {
      const { bloque, dueno } = suceso;
      return [{ desde: `orden-${bloque.orden}`, hacia: idDeBloque(bloque), que: `${dueno.kib} KiB` }];
    }
    case 'parte': {
      const { bloque } = suceso;
      const orden = bloque.orden - 1;
      const mitad = (inicio: number, tramo: readonly [number, number]): Viaje => ({
        desde: idDeBloque(bloque),
        hacia: `orden-${orden}`,
        que: String(empiezaEn(inicio)),
        tramo,
      });
      return [mitad(bloque.inicio, [0, 0.7]), mitad(bloque.inicio + paginasDe(orden), [0.3, 1])];
    }
    case 'entrega':
      return [
        { desde: `orden-${suceso.bloque.orden}`, hacia: idDeBloque(suceso.bloque), que: suceso.dueno.letra },
      ];
    case 'libera': {
      const { bloque } = suceso;
      return [
        { desde: idDeBloque(bloque), hacia: `orden-${bloque.orden}`, que: String(empiezaEn(bloque.inicio)) },
      ];
    }
    case 'junta': {
      const { inicio, orden } = suceso.bloque;
      return [{ desde: `orden-${orden - 1}`, hacia: `orden-${orden}`, que: String(empiezaEn(inicio)) }];
    }
    case 'no-cabe':
      return [{ desde: `orden-${suceso.orden}`, hacia: 'sin-servir', que: `${suceso.kib} KiB` }];
    case 'a-medias':
    case 'medida-imposible':
    case 'nada-a-medias':
    case 'no-existe':
      return [];
  }
}

export const viajesDe = ({
  sucesos,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] => sucesos.flatMap(alPasar);
