/** Qué hay en cada celda, qué acaba de cruzar y cuánto miden las tres cuentas. Los números son los del motor. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { desensamblar } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-cuello-de-botella/motor.ts';

type Viaje = Estado['ultimos'][number];
type Clase = Viaje['clase'];

/** Donde acaban las órdenes de cada programa: en el bucle, detrás va el 1 que suma a su primera orden. */
const ORDENES: Readonly<Record<Configuracion['programa'], number>> = { bucle: 8, seguido: 7 };
const SUMA = 9;
const LISTA = 10;

export interface Celda {
  readonly celda: number;
  readonly numero: number;
  /** Cómo se lee ese número si el procesador lo busca como orden. */
  readonly orden: string | null;
  /** Lo que hay que saber de ella para seguir la cuenta. */
  readonly nombre: 'suma' | 'lista' | null;
  /** Lo que se ha traído de ella o se ha llevado a ella en este turno. */
  readonly toca: Viaje['sentido'] | null;
  readonly clase: Clase | null;
}

export interface Memoria {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly tubo: IdPieza;
  readonly viaje: Viaje | null;
  readonly celdas: readonly Celda[];
}

/** Las memorias que hay, cada una con su tubo y lo que ha pasado por él en este turno. */
export function memoriasDe({ configuracion, maquina, ordenes, ultimos }: Estado): readonly Memoria[] {
  const { programa, lista } = configuracion;
  const montar = (
    id: IdPieza,
    nombre: string,
    tubo: IdPieza,
    numeros: readonly number[],
    viaje: Viaje | null,
    que: 'todo' | 'ordenes' | 'datos',
  ): Memoria => ({
    id,
    nombre,
    tubo,
    viaje,
    celdas: numeros.map((numero, celda) => {
      const toca = viaje?.celda === celda ? viaje : null;
      return {
        celda,
        numero,
        orden: que !== 'datos' && celda < ORDENES[programa] ? desensamblar(numero) : null,
        nombre:
          que === 'ordenes'
            ? null
            : celda === SUMA
              ? 'suma'
              : celda >= LISTA && celda < LISTA + lista.length
                ? 'lista'
                : null,
        toca: toca?.sentido ?? null,
        clase: toca?.clase ?? null,
      };
    }),
  });
  if (ordenes === null)
    return [montar('memoria', 'Memoria', 'tubo', maquina.memoria, ultimos[0] ?? null, 'todo')];
  const deOrden = ultimos.find(({ clase }) => clase === 'ordenes') ?? null;
  const deDato = ultimos.find(({ clase }) => clase !== 'ordenes') ?? null;
  return [
    montar('memoria-de-ordenes', 'Memoria de órdenes', 'tubo-de-ordenes', ordenes, deOrden, 'ordenes'),
    montar('memoria-de-datos', 'Memoria de datos', 'tubo-de-datos', maquina.memoria, deDato, 'datos'),
  ];
}

export const CUENTAS = [
  ['cuenta-ordenes', 'ordenes', 'Órdenes'],
  ['cuenta-direcciones', 'direcciones', 'Saber dónde mirar'],
  ['cuenta-datos', 'datos', 'Números de la cuenta'],
] as const satisfies readonly (readonly [IdPieza, Clase, string])[];

/**
 * Lo que mide una palabra en las tres cuentas, de 0 a 1. Por un tubo pasa una en cada turno, así que ninguna cuenta
 * puede pasar de los turnos que dura la historia.
 */
export const pasoDeLaCuenta = (turnos: number): number => 1 / Math.max(1, turnos);
