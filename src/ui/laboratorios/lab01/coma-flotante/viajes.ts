/** Qué números se mueven en cada paso, y de dónde a dónde. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { FORMATOS, legible } from '#dominio/laboratorios/lab01/comun/flotante.ts';
import type { Etapa } from '#dominio/laboratorios/lab01/comun/camino.ts';
import type {
  Contexto,
  EstadoDeFlotante,
  SucesoDeFlotante,
} from '#dominio/laboratorios/lab01/coma-flotante/estado.ts';
import { motorDeFlotante } from '#dominio/laboratorios/lab01/coma-flotante/motor.ts';
import { bitsDe } from '#dominio/laboratorios/lab01/coma-flotante/programa.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

interface PasoDado {
  readonly sucesos: readonly SucesoDeFlotante[];
  readonly anterior: EstadoDeFlotante;
  readonly estado: EstadoDeFlotante;
}

function deLaEtapa(
  contexto: Contexto,
  etapa: Etapa,
  anterior: EstadoDeFlotante,
  escribir: (patron: bigint) => string,
): readonly Viaje[] {
  const losDos = ['a', 'b'] as const;
  switch (etapa.etapa) {
    case 'separar':
      return losDos.map((cual) => ({
        desde: `var-${contexto[cual]}`,
        hacia: `camino/${cual}`,
        que: escribir(bitsDe(anterior, contexto[cual])),
      }));
    case 'operar':
      return losDos.map((cual) => ({ desde: `camino/${cual}`, hacia: 'camino/registro', que: cual }));
    case 'juntar':
      return [
        { desde: 'camino/registro', hacia: 'regla/elegido', que: escribir(etapa.patron), tramo: [0, 0.5] },
      ];
    case 'regla':
    case 'alinear':
    case 'normalizar':
    case 'redondear':
      return [];
  }
}

export function viajes({ sucesos, anterior, estado }: PasoDado): readonly Viaje[] {
  const escribir = (patron: bigint): string => legible(FORMATOS[estado.formato], patron).replaceAll('`', '');
  const existe = (cuando: EstadoDeFlotante, id: IdPieza): boolean =>
    motorDeFlotante.examinar(cuando, id) !== null;
  const primeroQueExista = (...ids: readonly IdPieza[]): IdPieza | undefined =>
    ids.find((id) => existe(anterior, id));

  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'etapa':
        return estado.porDentro ? deLaEtapa(suceso.contexto, suceso.etapa, anterior, escribir) : [];
      case 'guardada': {
        const { linea, nombre, patron } = suceso;
        const origen =
          linea.clase === 'copia' ? `var-${linea.de}` : primeroQueExista('regla/elegido', 'camino/registro');
        return origen === undefined
          ? []
          : [{ desde: origen, hacia: `var-${nombre}`, que: escribir(patron), tramo: [0.5, 1] }];
      }
      case 'comparada': {
        const { linea } = suceso;
        if (linea.clase !== 'compara') return [];
        const suya: IdPieza = `programa/linea-${String(estado.lineas.indexOf(linea) + 1)}`;
        return [...new Set([linea.a, linea.b])]
          .map((nombre): Viaje => ({
            desde: `var-${nombre}`,
            hacia: suya,
            que: escribir(bitsDe(anterior, nombre)),
          }))
          .filter(({ hacia }) => existe(estado, hacia));
      }
      case 'desde-el-principio':
      case 'siguiente':
      case 'dato-cambiado':
      case 'operacion-elegida':
      case 'modo-elegido':
      case 'subnormales-elegidos':
      case 'no-procede':
        return [];
    }
  });
}
