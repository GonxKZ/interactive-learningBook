import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CASILLAS, cuantasChocan, esClave, FUNCIONES } from './familia.ts';
import type { Pareja } from './familia.ts';
import { describir, narrar } from './palabras.ts';
import { deFila, deFuncion, dePareja, examinar, piezas } from './piezas.ts';

/** Probar todas las funciones con otras dos claves. */
export interface Accion {
  readonly tipo: 'probar';
  readonly pareja: Pareja;
}

export interface Configuracion {
  readonly parejas: readonly [Pareja, ...Pareja[]];
}

export interface Estado {
  /** Las que se han probado. La última es la que se ve. */
  readonly probadas: readonly [Pareja, ...Pareja[]];
  readonly guion: readonly Pareja[];
}

export type Hecho =
  | {
      readonly tipo: 'cambia';
      readonly pareja: Pareja;
      readonly chocan: number;
      /** De las que tienen a = 1, que son las que solo suman. */
      readonly soloSumando: number;
    }
  | { readonly tipo: 'iguales' | 'no-es-clave' | 'ya-es-esa' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

/** Las que se guardan apuntadas. Las más antiguas se olvidan. */
export const APUNTADAS = 6;

/** La que se está viendo. */
export const laDeAhora = ({ probadas }: Estado): Pareja => probadas.at(-1) ?? probadas[0];

const misma = ([una, otra]: Pareja, [esta, aquella]: Pareja): boolean =>
  (una === esta && otra === aquella) || (una === aquella && otra === esta);

const TODAS = [
  ...FUNCIONES.map(deFuncion),
  ...[...new Set(FUNCIONES.map(({ a }) => a))].map(deFila),
  ...Array.from({ length: APUNTADAS }, (_, lugar) => dePareja(lugar)),
];

function reducir(estado: Estado, { pareja }: Accion): Transicion<Estado, Suceso> {
  const nada = (tipo: 'iguales' | 'no-es-clave' | 'ya-es-esa'): Transicion<Estado, Suceso> => ({
    estado,
    sucesos: [{ tipo, piezas: [] }],
  });
  if (!pareja.every(esClave)) return nada('no-es-clave');
  if (pareja[0] === pareja[1]) return nada('iguales');
  if (misma(pareja, laDeAhora(estado))) return nada('ya-es-esa');
  const [primera, ...resto] = [...estado.probadas, pareja].slice(-APUNTADAS);
  const [toca, ...quedan] = estado.guion;
  const ahora: Estado = {
    probadas: [primera ?? pareja, ...resto],
    guion: toca !== undefined && misma(toca, pareja) ? quedan : [],
  };
  const cambian = TODAS.filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  return {
    estado: ahora,
    sucesos: [
      {
        ...{ tipo: 'cambia', pareja, chocan: cuantasChocan(pareja) },
        ...{ soloSumando: cuantasChocan(pareja, [1]), piezas: cambian },
      },
    ],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-hash-universal',
  iniciar: ({ parejas: [primera, ...guion] }) => ({ probadas: [primera], guion }),
  reducir,
  siguiente: ({ guion: [pareja] }) => (pareja === undefined ? null : { tipo: 'probar', pareja }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'todas las parejas chocan con el mismo número de funciones',
      seCumple: ({ probadas: [primera, ...resto] }) =>
        resto.every((pareja) => cuantasChocan(pareja) === cuantasChocan(primera)),
    },
    {
      nombre: 'dos claves chocan como mucho con una de cada tres funciones',
      seCumple: ({ probadas }) =>
        probadas.every((pareja) => CASILLAS * cuantasChocan(pareja) <= FUNCIONES.length),
    },
  ],
};
