/** Una tubería de Java paso a paso, con la que escriba el lector. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';
import { contar, loQueToca } from './textos.ts';
import { arrancar, columnaDe, darPaso } from './tuberia.ts';
import type { Estado } from './tuberia.ts';

export type { Estado } from './tuberia.ts';

export interface Configuracion {
  /** La tubería, en Java. */
  readonly programa: string;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export interface Suceso {
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}

function reducir(antes: Estado): Transicion<Estado, Suceso> {
  const { estado, hechos } = darPaso(antes);
  const ids = new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)]);
  const cambiadas = [...ids].filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ texto: contar(antes, hechos, estado), piezas: cambiadas }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tuberia-perezosa',
  iniciar: ({ programa }) => arrancar(programa),
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'seguir' }),
  describir: (_, estado) => loQueToca(estado),
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'solo hay un elemento bajando a la vez',
      seCumple: ({ elementos, va }) =>
        elementos.filter(({ como }) => como === 'va').every(({ id }) => id === va),
    },
    {
      nombre: 'los elementos se piden en el orden de la fuente, sin saltarse ninguno',
      seCumple: ({ elementos }) =>
        elementos.every(({ como }, lugar) => como === 'espera' || elementos[lugar - 1]?.como !== 'espera'),
    },
    {
      nombre: 'en la última fila se lee, de izquierda a derecha, lo que ha llegado',
      seCumple: ({ elementos, salida }) =>
        elementos
          .filter(({ como }) => como === 'llega')
          .toSorted((uno, otro) => columnaDe(uno) - columnaDe(otro))
          .every(({ valor }, lugar) => valor === salida[lugar]),
    },
  ],
};
