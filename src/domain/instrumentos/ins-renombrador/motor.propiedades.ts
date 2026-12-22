import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelRenombrador } from './instrumento.ts';
import { enOrden, motor, terminado } from './motor.ts';
import type { Accion, Estado } from './motor.ts';
import type { Instruccion } from './programas.ts';

probarAccionesDelLector(mesaDelRenombrador, fc.constantFrom<Accion>({ tipo: 'entrar' }, { tipo: 'ciclo' }));

const nombre = fc.constantFrom('rax', 'rcx', 'rdx');

const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({
    texto: fc.constant('mov'),
    operacion: fc.constant('pone' as const),
    destino: nombre,
    lee: fc.constant([]),
    dato: fc.integer({ min: 0, max: 9 }),
  }),
  fc.record({
    texto: fc.constant('imul'),
    operacion: fc.constantFrom('multiplica' as const, 'suma' as const),
    destino: nombre,
    lee: fc.tuple(nombre, nombre),
    dato: fc.constant(0),
  }),
  fc.record({
    texto: fc.constant('mov a memoria'),
    operacion: fc.constant('guarda' as const),
    destino: fc.constant(null),
    lee: fc.tuple(nombre, nombre),
    dato: fc.constant(0),
  }),
);

function hastaElFinal(programa: readonly Instruccion[], fisicos: number, renombra: boolean): Estado {
  let estado = motor.iniciar({
    programa,
    valores: [
      ['rax', 1],
      ['rcx', 2],
      ['rdx', 3],
    ],
    fisicos,
    renombra,
    leeAntes: true,
  });
  for (let i = 0; i < 1000; i++) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

const programas = fc.array(instruccion, { minLength: 1, maxLength: 14 });

test.prop([programas, fc.integer({ min: 4, max: 20 }), fc.boolean()])(
  'cualquier programa acaba y deja lo mismo que haciéndolo de una en una',
  (programa, fisicos, renombra) => {
    const estado = hastaElFinal(programa, fisicos, renombra);
    expect(terminado(estado)).toBe(true);
    const { valores, guardado } = enOrden(estado);
    expect(estado.guardado).toEqual(guardado);
    for (const [cual, registro] of Object.entries(estado.tabla))
      expect(estado.registros[registro - 1]).toEqual({ valor: valores[cual], listo: true });
  },
);

test.prop([programas])('renombrar con registros de sobra nunca tarda más', (programa) => {
  const con = hastaElFinal(programa, 40, true);
  const sin = hastaElFinal(programa, 40, false);
  expect(con.ciclo).toBeLessThanOrEqual(sin.ciclo);
});
