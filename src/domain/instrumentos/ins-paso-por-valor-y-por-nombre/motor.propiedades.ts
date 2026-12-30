import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { escribir, leer, numero, opera, seLee, variable } from './expresion.ts';
import type { Expresion, Signo } from './expresion.ts';
import { delArgumento, motor } from './motor.ts';
import { ARGUMENTOS, FUERA } from './procedimientos.ts';

const SIGNOS: readonly Signo[] = ['+', '-', '×', '/'];

const { formula } = fc.letrec<{ formula: Expresion }>((tie) => ({
  formula: fc.oneof(
    { maxDepth: 3 },
    fc.integer({ min: 0, max: 9 }).map(numero),
    fc.constantFrom(...FUERA.variables).map(variable),
    tie('formula').map((indice): Expresion => ({ tipo: 'elemento', de: 'v', indice })),
    fc
      .tuple(tie('formula'), fc.constantFrom(...SIGNOS), tie('formula'))
      .map(([a, signo, b]) => opera(a, signo, b)),
  ),
}));

test.prop([formula])('lo que se escribe se vuelve a leer igual', (e) => {
  const otra = leer(escribir(e), FUERA);
  expect(seLee(otra) ? otra : otra.porque).toEqual(e);
});

const alFinal = (x: string, porValor: readonly string[]) => {
  let estado = motor.iniciar({
    procedimiento: 'suma',
    argumentos: { ...ARGUMENTOS.suma, x },
    porValor,
    renombra: true,
  });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion).estado;
  return estado;
};

test.prop([fc.integer({ min: 0, max: 9 }), fc.boolean()])(
  'si el argumento no depende de `i`, da igual cómo se pase',
  (cual, conT) => {
    const x = conT ? `t + ${cual}` : String(cual);
    const [nombre, valor] = [alFinal(x, ['n']), alFinal(x, ['n', 'x'])];
    expect(nombre.memoria.dentro['suma']).toBe(valor.memoria.dentro['suma']);
    expect([nombre, valor].map((estado) => delArgumento(estado, 'x').length)).toEqual([4, 1]);
  },
);
