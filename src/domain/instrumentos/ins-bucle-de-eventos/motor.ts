/** El bucle de eventos paso a paso, con las promesas y los temporizadores de un programa que puede escribir el lector. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import { arrancar, darPaso, queToca } from './bucle.ts';
import type { Estado } from './bucle.ts';
import { examinar, piezas, todasLasPiezas } from './piezas.ts';
import { contar, loQueToca } from './textos.ts';

export type { Estado } from './bucle.ts';

export interface Configuracion {
  /** El trozo de JavaScript que se ejecuta. */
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

const enOrden = (numeros: readonly number[]): boolean =>
  numeros.every((uno, lugar) => lugar === 0 || (numeros[lugar - 1] ?? uno) <= uno);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-bucle-de-eventos',
  iniciar: ({ programa }) => arrancar(programa),
  reducir,
  siguiente: (estado) => (queToca(estado) === null ? null : { tipo: 'seguir' }),
  describir: (_, estado) => loQueToca(estado),
  narrar: ({ texto, piezas: cuales }) => (cuales.length === 0 ? { texto } : { texto, piezas: cuales }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada función apuntada está en un solo sitio',
      seCumple: ({ enMarcha, micro, temporizadores, promesas }) => {
        const todas = [
          ...(enMarcha === null ? [] : [enMarcha]),
          ...micro,
          ...temporizadores,
          ...promesas.flatMap(({ esperan }) => esperan),
        ].map(({ id }) => id);
        return new Set(todas).size === todas.length;
      },
    },
    {
      nombre: 'los temporizadores salen en el orden en que vencen, y el reloj no se salta ninguno',
      seCumple: ({ ahora, temporizadores }) => enOrden([ahora, ...temporizadores.map(({ vence }) => vence)]),
    },
    {
      nombre: 'nadie espera a una promesa que ya se ha cumplido',
      seCumple: ({ promesas }) =>
        promesas.every(({ cumplida, esperan }) => !cumplida || esperan.length === 0),
    },
  ],
};
