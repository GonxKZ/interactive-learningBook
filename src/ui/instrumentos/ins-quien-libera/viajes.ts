import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import { renglones } from '#dominio/instrumentos/ins-quien-libera/piezas.ts';
import { idDeTrozo, idDeVariable } from '#dominio/instrumentos/ins-quien-libera/textos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** De qué renglón sale el paso que toca. */
const renglonDe = ({ configuracion, ahora }: Estado): IdPieza | null =>
  renglones(configuracion).find(({ pasos }) => pasos.includes(ahora))?.id ?? null;

export function viajesDe({
  sucesos: [suceso],
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  const renglon = renglonDe(anterior);
  if (renglon === null) return [];
  switch (suceso?.tipo) {
    case 'crea':
      return [{ desde: renglon, hacia: idDeVariable(suceso.variable), que: 'dirección' }];
    case 'copia':
      return [{ desde: idDeVariable(suceso.de), hacia: idDeVariable(suceso.variable), que: 'dirección' }];
    case 'usa':
      return [
        { desde: idDeTrozo(suceso.trozo), hacia: renglon, que: 'prestado', tramo: [0, 0.5] },
        { desde: renglon, hacia: idDeTrozo(suceso.trozo), que: 'devuelto', tramo: [0.5, 1] },
      ];
    case 'guarda':
      return [{ desde: idDeTrozo(suceso.trozo), hacia: renglon, que: 'entregado' }];
    case 'libera':
      return [{ desde: renglon, hacia: idDeTrozo(suceso.trozo), que: 'libre' }];
    case 'comprueba':
    case 'termina':
    case 'pone':
    case 'quita':
    case 'cambia-de-camino':
    case 'no-procede':
    case undefined:
      return [];
  }
}
