/** El evento va de la cola a la caja de más adentro, sube de caja en caja y acaba en la que manda su transición. */
import type { Estado, Suceso } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';
import {
  idDeEstado,
  idDeEvento,
  idDeTransicion,
  suyasDe,
} from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'coge':
        return [
          {
            desde: idDeEvento(estado.atendidos.length + 1),
            hacia: idDeEstado(suceso.quien.id),
            que: suceso.evento,
          },
        ];
      case 'sube':
        return [
          { desde: idDeEstado(suceso.quien.id), hacia: idDeEstado(suceso.hacia.id), que: suceso.evento },
        ];
      case 'trata': {
        const lugar = suyasDe(estado.maquina, suceso.quien.id).findIndex(
          ({ evento }) => evento === suceso.evento,
        );
        return [
          {
            desde: idDeTransicion(suceso.quien.id, lugar + 1),
            hacia: idDeEstado(suceso.hacia.id),
            que: suceso.evento,
          },
        ];
      }
      case 'cola-llena':
      case 'entra':
      case 'llega':
      case 'nada-que-hacer':
      case 'no-existe':
      case 'sale':
      case 'se-olvida':
        return [];
    }
  });
