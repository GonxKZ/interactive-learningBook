import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { insAritmeticaDePunteros } from './instrumento.ts';
import { TAMANOS, aplicar, empezar } from './maquina.ts';
import type { Accion, Configuracion } from './maquina.ts';

const nombre = fc.constantFrom('p', 'q', 'fin', 'l', 'e', 'nadie');
const cuanto = fc.oneof(fc.integer({ min: -7, max: 7 }), fc.constantFrom(0.5, Number.NaN, Infinity));
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('mover' as const), puntero: nombre, cuanto }),
  fc.record({ tipo: fc.constant('mover-todos' as const), cuanto }),
  fc.record({ tipo: fc.constant('leer' as const), puntero: nombre }),
  fc.record({
    tipo: fc.constant('comparar' as const),
    izquierdo: nombre,
    operador: fc.constantFrom('==' as const, '<' as const),
    derecho: nombre,
  }),
  fc.record({ tipo: fc.constant('restar' as const), izquierdo: nombre, derecho: nombre }),
);

probarAccionesDelLector(insAritmeticaDePunteros, accion);

const tipos = fc.constantFrom('char', 'int', 'double', 'struct particula');
/** Un array de entre 1 y 9 elementos con dos punteros en sitios permitidos. */
const unArray = fc
  .record({ tipo: tipos, cuantos: fc.integer({ min: 1, max: 9 }), base: fc.integer({ min: 0, max: 64 }) })
  .chain(({ tipo, cuantos, base }) =>
    fc.record({
      i: fc.integer({ min: 0, max: cuantos }),
      j: fc.integer({ min: 0, max: cuantos }),
      configuracion: fc.constant({
        tipo,
        base,
        valores: Array.from({ length: cuantos }, (_, k) => String(k)),
      }),
    }),
  );

const montar = ({ configuracion, i, j }: { configuracion: object; i: number; j: number }): Configuracion => ({
  arrays: [{ nombre: 'a', tipo: 'int', base: 0, valores: [], ...configuracion }],
  punteros: [
    { nombre: 'p', sobre: 'a', indice: i },
    { nombre: 'q', sobre: 'a', indice: j },
  ],
  guion: [],
});

describe('las leyes de la aritmética de punteros, dentro de un array', () => {
  test.prop([unArray])('q - p es lo que hay que sumarle a p para llegar a q', (caso) => {
    const inicial = empezar(montar(caso));
    const resta = aplicar(inicial, { tipo: 'restar', izquierdo: 'q', derecho: 'p' }).estado;
    const distancia = Number(resta.cuenta?.valor);
    const llegada = aplicar(resta, { tipo: 'mover', puntero: 'p', cuanto: distancia }).estado;
    expect(llegada.parada).toBeNull();
    const [p, q] = llegada.punteros;
    expect(p?.direccion).toBe(q?.direccion);
    expect(p?.indice).toBe(q?.indice);
  });

  test.prop([unArray])('p < q dice lo mismo que comparar sus direcciones', (caso) => {
    const inicial = empezar(montar(caso));
    const [p, q] = inicial.punteros;
    const { cuenta } = aplicar(inicial, {
      tipo: 'comparar',
      izquierdo: 'p',
      operador: '<',
      derecho: 'q',
    }).estado;
    expect(cuenta?.valor).toBe((p?.direccion ?? 0) < (q?.direccion ?? 0) ? '1' : '0');
  });

  test.prop([unArray, fc.integer({ min: -12, max: 12 })])(
    'moverse n elementos son n veces el tamaño, o el programa se detiene',
    (caso, n) => {
      const inicial = empezar(montar(caso));
      const { estado } = aplicar(inicial, { tipo: 'mover', puntero: 'p', cuanto: n });
      const [antes, ahora] = [inicial.punteros[0], estado.punteros[0]];
      const cabe = caso.i + n >= 0 && caso.i + n <= caso.configuracion.valores.length;
      expect(estado.parada === null).toBe(cabe);
      expect((ahora?.direccion ?? 0) - (antes?.direccion ?? 0)).toBe(
        cabe ? n * TAMANOS[caso.configuracion.tipo] : 0,
      );
    },
  );
});
