import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { bytesDe, disposicionDe, leerDe, MAQUINAS, MIEMBROS, valeLoMismo } from './maquinas.ts';
import type { Maquina, Orden, Valor } from './maquinas.ts';

const orden = fc.constantFrom<Orden>('pequeño', 'grande');
const tipo = (potencia: number): fc.Arbitrary<Maquina['tipos']['char']> =>
  fc
    .integer({ min: 0, max: potencia })
    .chain((p) => fc.integer({ min: 0, max: p }).map((a) => ({ bytes: 2 ** p, alineacion: 2 ** a })));
const tipos = fc.record({ char: tipo(1), double: tipo(4), long: tipo(4) });
const valor: fc.Arbitrary<Valor> = fc.oneof(
  fc.record({ tipo: fc.constant('double' as const), valor: fc.double({ noNaN: true }) }),
  fc.record({
    tipo: fc.constant('long' as const),
    valor: fc.bigInt({ min: -(2n ** 63n), max: 2n ** 63n - 1n }).map(String),
  }),
);

describe('la disposición, con tipos de cualquier tamaño', () => {
  test.prop([tipos])('cubre todos los bytes, sin saltarse ni repetir ninguno', (cuales) => {
    const { tramos, bytes } = disposicionDe({ tipos: cuales });
    let siguiente = 0;
    for (const tramo of tramos) {
      expect(tramo.desde).toBe(siguiente);
      siguiente += tramo.bytes;
    }
    expect(siguiente).toBe(bytes);
  });

  test.prop([tipos])('respeta la alineación de cada uno y no gasta más relleno del necesario', (cuales) => {
    const { tramos, bytes } = disposicionDe({ tipos: cuales });
    const mayor = Math.max(...Object.values(cuales).map(({ alineacion }) => alineacion));
    expect(bytes % mayor).toBe(0);
    MIEMBROS.forEach(({ nombre, tipo: suyo }) => {
      const lugar = tramos.findIndex(({ miembro }) => miembro === nombre);
      const antes = tramos[lugar - 1];
      expect((tramos[lugar]?.desde ?? -1) % cuales[suyo].alineacion).toBe(0);
      if (antes?.miembro === null) expect(antes.bytes).toBeLessThan(cuales[suyo].alineacion);
    });
    expect(tramos[0]?.miembro).toBe('color');
  });
});

test.prop([valor, orden])('leer lo que se ha escrito devuelve lo mismo', (v, o) => {
  expect(valeLoMismo(leerDe(bytesDe(v, 8, o), v.tipo, o), v)).toBe(true);
});

test.prop([fc.integer({ min: -(2 ** 31), max: 2 ** 31 - 1 }), orden])(
  'también en un long de 4 bytes',
  (n, o) => {
    const v: Valor = { tipo: 'long', valor: String(n) };
    expect(leerDe(bytesDe(v, MAQUINAS.i386.tipos.long.bytes, o), 'long', o)).toEqual(v);
  },
);
