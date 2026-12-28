import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { AL_PRINCIPIO, aQuienEspera, loTiene, puedenSeguir, TODOS, turnoDe } from './mesa.ts';
import type { NombreDePlan, Situacion, Turno } from './mesa.ts';
import { describir, narrar } from './palabras.ts';
import { deFilosofo, examinar, piezas } from './piezas.ts';

export interface Accion {
  readonly tipo: 'mueve';
  readonly quien: number;
}

export interface Configuracion {
  readonly plan: NombreDePlan;
  /** A quién le va tocando si nadie interviene. */
  readonly turnos: readonly number[];
}

export interface Estado extends Situacion, Configuracion {
  /** Cuántos turnos de esos se han dado. */
  readonly dados: number;
  readonly comidas: readonly number[];
  /** Cuántas veces ha mirado cada uno sin poder hacer nada, desde que comió por última vez. */
  readonly enVano: readonly number[];
}

export interface Suceso {
  readonly quien: number;
  readonly que: Turno['que'];
  readonly palillo: number | null;
  /** Por quién va, si va por alguien. */
  readonly delante: number | null;
  readonly plan: NombreDePlan;
  /** Si después de esto no puede moverse nadie. */
  readonly seParan: boolean;
  readonly piezas: readonly string[];
}

const conUnoMas = (cuentas: readonly number[], quien: number): readonly number[] =>
  cuentas.with(quien, (cuentas[quien] ?? 0) + 1);

function reducir(estado: Estado, { quien }: Accion): Transicion<Estado, Suceso> {
  const { plan, turnos, dados, comidas, enVano } = estado;
  const { que, palillo, queda } = turnoDe(estado, quien, plan);
  const ahora: Estado = {
    ...estado,
    ...queda,
    dados: turnos[dados] === quien ? dados + 1 : dados,
    comidas: que === 'come' ? conUnoMas(comidas, quien) : comidas,
    enVano: que === 'come' ? enVano.with(quien, 0) : que === 'espera' ? conUnoMas(enVano, quien) : enVano,
  };
  const cambian = piezas().filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  return {
    estado: ahora,
    sucesos: [
      {
        ...{ quien, que, palillo, plan, delante: aQuienEspera(estado, quien, plan) },
        seParan: puedenSeguir(ahora, plan).length === 0,
        piezas: [...new Set([deFilosofo(quien), ...cambian])],
      },
    ],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-filosofos',
  iniciar: ({ plan, turnos }) => ({
    ...AL_PRINCIPIO,
    ...{ plan, turnos, dados: 0, comidas: TODOS.map(() => 0), enVano: TODOS.map(() => 0) },
  }),
  reducir,
  siguiente: (estado) => {
    const quien = estado.turnos[estado.dados];
    return quien === undefined || puedenSeguir(estado, estado.plan).length === 0
      ? null
      : { tipo: 'mueve', quien };
  },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'un palillo no lo tienen dos a la vez',
      seCumple: (estado) =>
        TODOS.every(
          (palillo) => TODOS.filter((quien) => loTiene(estado, quien, palillo, estado.plan)).length <= 1,
        ),
    },
    {
      nombre: 'siempre hay alguien que puede seguir',
      seCumple: (estado) => puedenSeguir(estado, estado.plan).length > 0,
      exigible: ({ plan }) => plan !== 'izquierdo',
    },
  ],
};
