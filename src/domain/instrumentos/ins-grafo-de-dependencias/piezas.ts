/** Lo que se puede señalar: cada paso, cada transacción, y si hay un orden en serie que dé lo mismo. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { choquesDe, cicloDe, enSerie, escribirPaso } from './historia.ts';
import type { Estado } from './motor.ts';

const CLASES = {
  rw: 'La primera lee y la segunda escribe después. Si fueran al revés, la primera leería otra cosa.',
  wr: 'La primera escribe y la segunda lee lo que ha escrito.',
  ww: 'Las dos escriben, y queda lo de la última.',
  rr: '',
} as const;

function examinarPaso({ historia }: Estado, lugar: number): PiezaViva | null {
  const paso = historia[lugar];
  if (paso === undefined) return null;
  const { op, tx, dato } = paso;
  const choques = choquesDe(historia);
  const detras = choques.filter(({ antes }) => antes === lugar);
  const anterior = historia.slice(0, lugar).findLast((otro) => otro.op === 'w' && otro.dato === dato);
  return {
    id: `historia/${lugar + 1}`,
    padre: 'historia',
    nombre: `El paso ${lugar + 1}`,
    valor: escribirPaso(paso),
    explicacion:
      op === 'w'
        ? `La ${tx} escribe ${dato}.`
        : anterior === undefined
          ? `La ${tx} lee ${dato} como estaba al empezar.`
          : `La ${tx} lee ${dato} con lo que ha dejado la ${anterior.tx}.`,
    partes: [],
    relaciones: detras.flatMap(({ despues }) => {
      const otro = historia[despues];
      return otro === undefined
        ? []
        : [
            {
              tipo: 'precede' as const,
              hacia: `historia/${despues + 1}`,
              explicacion: `Choca con ${escribirPaso(otro)}. ${CLASES[`${op}${otro.op}`]}`,
            },
          ];
    }),
  };
}

function examinarTransaccion({ historia, quedan }: Estado, tx: number): PiezaViva {
  const dados = historia.filter((paso) => paso.tx === tx);
  const faltan = quedan.filter((paso) => paso.tx === tx);
  const choques = choquesDe(historia);
  const hacia = new Map<number, string[]>();
  for (const { antes, despues } of choques) {
    const [uno, otro] = [historia[antes], historia[despues]];
    if (uno?.tx !== tx || otro === undefined) continue;
    hacia.set(otro.tx, [...(hacia.get(otro.tx) ?? []), `${escribirPaso(uno)} y ${escribirPaso(otro)}`]);
  }
  const suyos = dados.length + faltan.length;
  return {
    id: `t${tx}`,
    padre: null,
    nombre: `La transacción ${tx}`,
    valor:
      suyos === 0 ? 'sin pasos' : faltan.length === 0 ? 'ha acabado' : `${dados.length} de ${suyos} pasos`,
    explicacion:
      suyos === 0
        ? 'En esta historia no hace nada.'
        : faltan.length === 0
          ? 'Ha dado todos sus pasos.'
          : `Le quedan ${faltan.map(escribirPaso).join(', ')}. Los suyos van siempre en ese orden.`,
    partes: [],
    relaciones: [...hacia].map(([otra, motivos]) => ({
      tipo: 'precede' as const,
      hacia: `t${otra}`,
      explicacion: `La ${tx} tiene que ir antes que la ${otra}, por ${motivos.join(', ')}.`,
    })),
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { cuantas, historia, quedan } = estado;
  if (id === 'historia') {
    return {
      id,
      padre: null,
      nombre: 'La historia',
      valor: historia.length === 1 ? '1 paso' : `${historia.length} pasos`,
      explicacion: 'Lo que ha ido pasando, de arriba abajo. Cada transacción tiene su columna.',
      partes: historia.map((_, lugar) => `historia/${lugar + 1}`),
      relaciones: [],
    };
  }
  if (id === 'orden') {
    const orden = enSerie(cuantas, historia);
    const ciclo = cicloDe(cuantas, historia);
    return {
      id,
      padre: null,
      nombre: 'El orden en serie',
      valor: orden === null ? 'ninguno' : orden.join(', '),
      explicacion:
        orden === null
          ? `Hay un ciclo, ${ciclo?.join(' → ') ?? ''}. Cada una tendría que ir antes que la siguiente y también detrás, y no hay manera de ponerlas en fila.`
          : quedan.length === 0
            ? 'Ejecutarlas de una en una, en este orden, da lo mismo que esta mezcla.'
            : 'Con lo que ha pasado hasta ahora, este orden vale todavía.',
      partes: [],
      relaciones: [],
    };
  }
  const [, tx] = /^t([1-9])$/u.exec(id) ?? [];
  if (tx !== undefined && Number(tx) <= cuantas) return examinarTransaccion(estado, Number(tx));
  const [, lugar] = /^historia\/([1-9]\d*)$/u.exec(id) ?? [];
  return lugar === undefined ? null : examinarPaso(estado, Number(lugar) - 1);
}
