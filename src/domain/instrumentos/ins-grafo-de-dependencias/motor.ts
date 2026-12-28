/** Da los pasos de varias transacciones en el orden que se elija, y dibuja quién tiene que ir antes que quién. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PasoDado } from './historia.ts';
import { choquesDe, cicloDe, enSerie, escribirPaso, flechasDe, TOPES } from './historia.ts';
import { examinar } from './piezas.ts';

export interface Configuracion {
  /** Todos los pasos, en el orden en que se darán si el lector no elige otro. */
  readonly pasos: readonly PasoDado[];
}

export interface Estado {
  /** Cuántas transacciones hay. Van numeradas desde el 1. */
  readonly cuantas: number;
  readonly historia: readonly PasoDado[];
  readonly quedan: readonly PasoDado[];
}

export interface Accion {
  readonly tipo: 'dar';
  readonly tx: number;
}

export type Suceso =
  | {
      readonly tipo: 'paso';
      readonly paso: PasoDado;
      readonly lugar: number;
      /** Los pasos de antes con los que choca. */
      readonly choca: readonly { readonly paso: PasoDado; readonly lugar: number }[];
      /** El ciclo, si se acaba de cerrar. */
      readonly cierra: readonly number[] | null;
    }
  | { readonly tipo: 'no-hay'; readonly tx: number };

const siguienteDe = ({ quedan }: Estado, tx: number): PasoDado | undefined =>
  quedan.find((paso) => paso.tx === tx);

export const QUE_HACE = { r: 'lee', w: 'escribe' } as const;

const contar = ({ op, tx, dato }: PasoDado): string => `La ${tx} ${QUE_HACE[op]} ${dato}`;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-grafo-de-dependencias',
  iniciar: ({ pasos }) => {
    const quedan = pasos.slice(0, TOPES.pasos).filter(({ tx }) => tx >= 1 && tx <= TOPES.transacciones);
    return { cuantas: Math.max(1, ...quedan.map(({ tx }) => tx)), historia: [], quedan };
  },
  reducir: (estado, { tx }) => {
    const paso = siguienteDe(estado, tx);
    if (paso === undefined) return { estado, sucesos: [{ tipo: 'no-hay', tx }] };
    const { cuantas, historia, quedan } = estado;
    const ahora = [...historia, paso];
    return {
      estado: { cuantas, historia: ahora, quedan: quedan.filter((otro) => otro !== paso) },
      sucesos: [
        {
          tipo: 'paso',
          paso,
          lugar: historia.length,
          choca: choquesDe(ahora).flatMap(({ antes, despues }) => {
            const otro = historia[antes];
            return despues === historia.length && otro !== undefined ? [{ paso: otro, lugar: antes }] : [];
          }),
          cierra: cicloDe(cuantas, historia) === null ? cicloDe(cuantas, ahora) : null,
        },
      ],
    };
  },
  siguiente: ({ quedan }) => (quedan[0] === undefined ? null : { tipo: 'dar', tx: quedan[0].tx }),
  alternativas: ({ quedan }) =>
    [...new Set(quedan.map(({ tx }) => tx))].sort((a, b) => a - b).map((tx) => ({ tipo: 'dar', tx })),
  describir: ({ tx }, estado) => {
    const paso = siguienteDe(estado, tx);
    return paso === undefined ? `La ${tx} ya ha acabado` : contar(paso);
  },
  narrar: (suceso) => {
    if (suceso.tipo === 'no-hay') return { texto: `A la ${suceso.tx} no le queda ningún paso.` };
    const { paso, lugar, choca, cierra } = suceso;
    const otras = [...new Set(choca.map((otro) => otro.paso.tx))];
    return {
      texto: [
        `${contar(paso)}.`,
        ...(choca.length === 0
          ? ['No choca con nada de lo que ya ha pasado.']
          : [
              `Choca con ${choca.map((otro) => escribirPaso(otro.paso)).join(' y con ')}, así que ${otras.map((tx) => `la ${tx}`).join(' y ')} ${otras.length === 1 ? 'tiene' : 'tienen'} que ir antes que la ${paso.tx}.`,
            ]),
        ...(cierra === null
          ? []
          : [`Se ha cerrado un ciclo, ${cierra.join(' → ')}, y ya no hay orden en serie que valga.`]),
      ].join(' '),
      piezas: [
        `historia/${lugar + 1}`,
        ...choca.map((otro) => `historia/${otro.lugar + 1}`),
        `t${paso.tx}`,
        ...otras.map((tx) => `t${tx}`),
        'historia',
        'orden',
      ],
    };
  },
  piezas: ({ cuantas }) => [
    'historia',
    ...Array.from({ length: cuantas }, (_, cual) => `t${cual + 1}`),
    'orden',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'hay un orden en serie que vale, o hay un ciclo, y nunca las dos cosas',
      seCumple: ({ cuantas, historia }) =>
        (enSerie(cuantas, historia) === null) === (cicloDe(cuantas, historia) !== null),
    },
    {
      nombre: 'en el orden en serie, todas las flechas van hacia delante',
      seCumple: ({ cuantas, historia }) => {
        const orden = enSerie(cuantas, historia);
        return (
          orden === null ||
          [...flechasDe(historia)].every(([de, suyas]) =>
            [...suyas].every((a) => orden.indexOf(de) < orden.indexOf(a)),
          )
        );
      },
    },
  ],
};
