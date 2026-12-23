/**
 * Lo que dicen las fichas de las piezas, leído del texto y comparado con la memoria en cada paso. Quien se para a
 * medio cambio y toca una casilla tiene que leer lo que hay en ella en ese momento.
 */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { L1D_ZEN4 } from '../comun/geometria.ts';
import { ESTRATEGIAS, contenido, despuesDe, sumar } from './modelo.ts';
import type { Operacion } from './modelo.ts';
import { motor } from './motor.ts';
import type { Estado } from './tipos.ts';

const numero = (texto: string): number => Number(texto.replaceAll(/[\u202F\u00A0]/gu, '').replace('−', '-'));

/** Los elementos de los que habla una ficha: «el elemento 5», «los elementos 3 y 4», «los elementos del 1 al 8». */
function deQuienHabla(frase: string): readonly [number, number] {
  const [, desde = '0', hasta = desde] =
    /del (\d+) al (\d+)/u.exec(frase) ??
    /elementos (\d+) y (\d+)/u.exec(frase) ??
    /elemento (\d+)/u.exec(frase) ??
    [];
  return [Number(desde), Number(hasta)];
}

/** Lo que vale cada elemento, contando la operación en curso, sacado de una lista corriente. */
const valores = ({ datos, terminadas, enCurso }: Estado): readonly number[] =>
  [...terminadas, ...(enCurso === null ? [] : [enCurso])]
    .map(({ operacion }) => operacion)
    .reduce(despuesDe, datos.forma.inicial);

/** Las parejas de lo que dice una ficha y lo que hay. */
function loQueDice(
  estado: Estado,
  { id, valor, explicacion }: PiezaViva,
): readonly (readonly [unknown, unknown])[] {
  const v = valores(estado);
  const [, casilla] = /^casillas\/(\d+)$/u.exec(id) ?? [];
  if (casilla !== undefined && explicacion.startsWith('Guarda ') && !explicacion.includes('cero elementos')) {
    const [desde, hasta] = deQuienHabla(explicacion);
    const [, que, cuanto = '0'] =
      /hay que (sumar|restar)(?:le)? todavía ([\d\u202F]+)/u.exec(explicacion) ?? [];
    const falta = numero(cuanto) * (que === 'restar' ? -1 : 1) * (hasta - desde + 1);
    return [
      [
        explicacion.includes('Todavía no le ha llegado'),
        numero(valor) + falta !== sumar(v.slice(desde - 1, hasta)),
      ],
    ];
  }
  const [, elemento] = /^valores\/(\d+)$/u.exec(id) ?? [];
  if (elemento !== undefined) {
    const suyo = v[Number(elemento) - 1];
    const [, donde] = /^Está en la casilla (\d+)/u.exec(explicacion) ?? [];
    const [, una, otra] = /de la casilla (\d+) a la (\d+)/u.exec(explicacion) ?? [];
    return [
      [numero(valor), suyo],
      ...(donde === undefined
        ? []
        : [
            [
              explicacion.includes('no ha cambiado'),
              contenido(estado.datos, Number(donde)) !== suyo,
            ] as const,
          ]),
      ...(una === undefined || otra === undefined
        ? []
        : [
            [
              explicacion.includes('A medio cambio'),
              contenido(estado.datos, Number(otra)) - contenido(estado.datos, Number(una)) !== suyo,
            ] as const,
          ]),
    ];
  }
  return [];
}

function todasLasFichas(estado: Estado): readonly PiezaViva[] {
  const abrir = (id: IdPieza): readonly PiezaViva[] => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? [] : [pieza, ...pieza.partes.flatMap(abrir)];
  };
  return motor.piezas(estado).flatMap(abrir);
}

const operacion: fc.Arbitrary<Operacion> = fc.record({
  tipo: fc.constantFrom('anadir' as const, 'anadir' as const, 'preguntar' as const),
  desde: fc.integer({ min: 1, max: 8 }),
  hasta: fc.integer({ min: 1, max: 8 }),
  cuanto: fc.constantFrom(-5, -1, 1, 5),
});

test.prop([
  fc.constantFrom(...ESTRATEGIAS),
  fc.array(fc.integer({ min: -9, max: 9 }), { minLength: 8, maxLength: 8 }),
  fc.array(operacion, { minLength: 1, maxLength: 5 }),
])('cada ficha dice lo que hay, también a medio cambio', (estrategia, inicial, programa) => {
  let estado = motor.iniciar({ estrategia, inicial, programa, geometria: L1D_ZEN4 });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
    for (const ficha of todasLasFichas(estado))
      for (const [dice, hay] of loQueDice(estado, ficha))
        expect(dice, `${ficha.nombre} «${ficha.valor}»: ${ficha.explicacion}`).toEqual(hay);
  }
});
