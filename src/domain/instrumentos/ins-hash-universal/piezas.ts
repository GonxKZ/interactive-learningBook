/** Las piezas del tablero: cada función, las filas que comparten `a` y las parejas que se han probado. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  CASILLAS,
  casillaDe,
  chocan,
  cuantasChocan,
  FACTORES,
  FUNCIONES,
  primerResto,
  PRIMO,
  SUMANDOS,
} from './familia.ts';
import type { Funcion, Pareja } from './familia.ts';
import type { Estado } from './motor.ts';

export const deFuncion = ({ a, b }: Funcion): string => `funcion-${a}-${b}`;
export const deFila = (a: number): string => `fila-${a}`;
export const dePareja = (lugar: number): string => `pareja-${lugar}`;

export const piezas = ({ probadas }: Estado): readonly string[] => [
  ...FACTORES.map(deFila),
  ...probadas.map((_, lugar) => dePareja(lugar)),
];

const LA_DE_AHORA = ({ probadas }: Estado): Pareja => probadas.at(-1) ?? probadas[0];

const cuenta = (funcion: Funcion, clave: number): string =>
  `(${funcion.a}·${clave} + ${funcion.b}) mod ${PRIMO} es ${primerResto(funcion, clave)}, y entre ${CASILLAS} sobran ${casillaDe(funcion, clave)}`;

function examinarFuncion(estado: Estado, funcion: Funcion): PiezaViva {
  const pareja = LA_DE_AHORA(estado);
  const [una, otra] = pareja;
  return {
    id: deFuncion(funcion),
    padre: deFila(funcion.a),
    nombre: `Función con a = ${funcion.a} y b = ${funcion.b}`,
    valor: chocan(funcion, pareja)
      ? `las dos a la ${casillaDe(funcion, una)}`
      : `una a la ${casillaDe(funcion, una)} y otra a la ${casillaDe(funcion, otra)}`,
    explicacion: `Con la ${una}, ${cuenta(funcion, una)}. Con la ${otra}, ${cuenta(funcion, otra)}.`,
    partes: [],
    relaciones: [],
  };
}

function examinarFila(estado: Estado, a: number): PiezaViva {
  const pareja = LA_DE_AHORA(estado);
  const suyas = cuantasChocan(pareja, [a]);
  return {
    id: deFila(a),
    padre: null,
    nombre: `Las funciones con a = ${a}`,
    valor: `chocan en ${suyas} de ${PRIMO}`,
    explicacion:
      a === 1
        ? 'No multiplican, solo suman b. Entre ellas hay parejas que no chocan nunca y otras que chocan en la mayoría.'
        : `Multiplican la clave por ${a} antes de sumar b. Cada fila reparte los choques a su manera, y entre todas salen los mismos.`,
    partes: SUMANDOS.map((b) => deFuncion({ a, b })),
    relaciones: [],
  };
}

function examinarPareja({ probadas }: Estado, lugar: number): PiezaViva | null {
  const pareja = probadas[lugar];
  if (pareja === undefined) return null;
  const [una, otra] = pareja;
  const todas = cuantasChocan(pareja);
  return {
    id: dePareja(lugar),
    padre: null,
    nombre: `Claves ${una} y ${otra}`,
    valor: `chocan en ${todas} de ${FUNCIONES.length}`,
    explicacion: `Es menos de una de cada ${CASILLAS}. De las ${PRIMO} que solo suman, chocan en ${cuantasChocan(pareja, [1])}.`,
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const [, clase, primero = '', segundo] = /^(funcion|fila|pareja)-(\d+)(?:-(\d+))?$/u.exec(id) ?? [];
  const [a, b] = [Number(primero), Number(segundo)];
  if (clase === 'funcion') {
    const funcion = FUNCIONES.find((una) => una.a === a && una.b === b);
    return funcion === undefined || id !== deFuncion(funcion) ? null : examinarFuncion(estado, funcion);
  }
  if (segundo !== undefined || primero !== String(a)) return null;
  if (clase === 'fila') return FACTORES.includes(a) ? examinarFila(estado, a) : null;
  return clase === 'pareja' ? examinarPareja(estado, a) : null;
}
