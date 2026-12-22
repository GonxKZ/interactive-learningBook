import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { avisa } from './analizador.ts';
import type { Condicion, Funcion, Sentencia } from './funcion.ts';
import { entradaQueFalla, ejecutarFuncion } from './funcion.ts';

const condiciones: fc.Arbitrary<Condicion> = fc.record({
  variable: fc.constantFrom('n', 'm'),
  signo: fc.constantFrom<Condicion['signo']>('<', '>=', '=='),
  valor: fc.integer({ min: 0, max: 3 }),
});
const conFuncion = condiciones.map((condicion): Condicion => ({ ...condicion, detras: 'pregunta' }));

const { bloque } = fc.letrec<{ sentencia: Sentencia; bloque: readonly Sentencia[] }>((tie) => ({
  bloque: fc.array(tie('sentencia'), { maxLength: 3 }),
  sentencia: fc.oneof(
    { depthSize: 'small', withCrossShrink: true },
    fc.constant<Sentencia>({ tipo: 'asigna', valor: 1 }),
    fc.constant<Sentencia>({ tipo: 'usa' }),
    fc.constant<Sentencia>({ tipo: 'devuelve', valor: 0 }),
    fc.boolean().map((escribe): Sentencia => ({ tipo: 'presta', a: 'rellena', escribe })),
    fc
      .tuple(fc.oneof(condiciones, conFuncion), tie('bloque'), tie('bloque'))
      .map(([condicion, entonces, sino]): Sentencia => ({ tipo: 'si', condicion, entonces, sino })),
  ),
}));
const funciones: fc.Arbitrary<Funcion> = bloque.map((cuerpo) => ({
  id: 'inventada',
  nombre: 'inventada',
  variable: 'x',
  entradas: [
    { nombre: 'n', desde: 0, hasta: 3, prueba: 0 },
    { nombre: 'm', desde: 0, hasta: 3, prueba: 0 },
  ],
  cuerpo,
}));
const falla = (funcion: Funcion): boolean => entradaQueFalla(funcion) !== null;

describe('las garantías de cada lado', () => {
  test.prop([funciones])('si contando todos los caminos calla, no hay ningún fallo', (funcion) => {
    if (!avisa('todos-los-caminos', funcion)) expect(falla(funcion)).toBe(false);
  });

  test.prop([funciones])('comparar condiciones tampoco deja pasar ninguno, y avisa menos', (funcion) => {
    if (!avisa('compara-condiciones', funcion)) expect(falla(funcion)).toBe(false);
    if (avisa('compara-condiciones', funcion)) expect(avisa('todos-los-caminos', funcion)).toBe(true);
  });

  test.prop([funciones])('si avisa el que solo habla con seguridad, el fallo existe', (funcion) => {
    if (avisa('solo-seguro', funcion)) expect(falla(funcion)).toBe(true);
  });

  test.prop([funciones])('si avisa el que ejecuta una prueba, el fallo existe', (funcion) => {
    if (avisa('una-ejecucion', funcion)) expect(falla(funcion)).toBe(true);
  });

  test.prop([funciones])('la entrada que enseña como culpable falla de verdad', (funcion) => {
    const entrada = entradaQueFalla(funcion);
    if (entrada !== null) expect(ejecutarFuncion(funcion, entrada)).toBe('usa-sin-valor');
  });
});
