/** Lo que dice cada byte de la tira en la lectura que está puesta: qué letra es, o por cuánto se multiplica. */
import type { EstadoDelVisor } from './estado.ts';
import { LARGO } from './estado.ts';
import { esTexto, leer } from './lecturas.ts';
import { pesoDeByte, TAMANOS } from './numeros.ts';
import { unaLetra } from './texto.ts';

export interface Casilla {
  /** La letra o el peso. Una letra de varios bytes está solo en el primero. */
  readonly dice: string;
  /**
   * `null` si la lectura no llega hasta él. `fin` es el cero en el que acaba un texto, y `error`, el byte en el que se
   * para. De un número con decimales no hay nada que decir byte a byte.
   */
  readonly clase: 'letra' | 'peso' | 'decimal' | 'fin' | 'error' | null;
  /** Si empieza o acaba en él una letra, o el número entero. */
  readonly empieza: boolean;
  readonly acaba: boolean;
  /** Los bytes de lo que empieza en él. Cero, si no empieza nada. */
  readonly cuantos: number;
}

const NADA: Casilla = { dice: '', clase: null, empieza: false, acaba: false, cuantos: 0 };

type EnSuLugar = readonly [lugar: number, casilla: Casilla];

const juntas = (
  desde: number,
  cuantos: number,
  clase: Casilla['clase'],
  dice: (cual: number) => string,
): readonly EnSuLugar[] =>
  Array.from({ length: cuantos }, (_, cual) => [
    desde + cual,
    {
      dice: dice(cual),
      clase,
      empieza: cual === 0,
      acaba: cual === cuantos - 1,
      cuantos: cual === 0 ? cuantos : 0,
    },
  ]);

function lasQueDicenAlgo(estado: EstadoDelVisor): readonly EnSuLugar[] {
  const { como, cursor, orden } = estado;
  const leido = leer(estado, como);
  if (leido.clase === 'texto') {
    const { caracteres, error, cuantos } = leido;
    return [
      ...caracteres.flatMap((letra) =>
        juntas(letra.desde, letra.cuantos, 'letra', (cual) => (cual === 0 ? unaLetra(letra.texto) : '')),
      ),
      error === null
        ? [cursor + cuantos, { ...NADA, clase: 'fin' }]
        : [error.lugar, { ...NADA, clase: 'error' }],
    ];
  }
  if (leido.clase === 'no-cabe' || esTexto(como)) return [];
  const mide = TAMANOS[como];
  return como === 'f32' || como === 'f64'
    ? juntas(cursor, mide, 'decimal', () => '')
    : juntas(cursor, mide, 'peso', (cual) => pesoDeByte(cual, mide, orden));
}

export function casillas(estado: EstadoDelVisor): readonly Casilla[] {
  const dichas = new Map(lasQueDicenAlgo(estado));
  return Array.from({ length: LARGO }, (_, lugar) => dichas.get(lugar) ?? NADA);
}
