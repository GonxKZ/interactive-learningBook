import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { ALGORITMOS, contar, suelo, tope } from './contar.ts';
import type { Prueba } from './contar.ts';
import { mesaDelContador } from './instrumento.ts';
import type { Accion } from './motor.ts';

const accion = fc.oneof(
  fc.constant<Accion>({ tipo: 'probar' }),
  fc.integer({ min: -5, max: 300 }).map((n): Accion => ({ tipo: 'probar-con', n })),
);

probarAccionesDelLector(mesaDelContador, accion, { historias: 20 });

const prueba = fc.record<Prueba>({
  algoritmo: fc.constantFrom(...ALGORITMOS),
  entrada: fc.constantFrom('en-orden', 'al-reves', 'al-azar'),
  semilla: fc.nat(),
});

test.prop([prueba, fc.integer({ min: 1, max: 24 })], { numRuns: casos(400) })(
  'la cuenta queda siempre entre el suelo y el tope',
  (cual, n) => {
    expect(contar(cual, n)).toBeGreaterThanOrEqual(suelo(cual, n));
    expect(contar(cual, n)).toBeLessThanOrEqual(tope(cual, n));
  },
);

test.prop([fc.constantFrom('insercion', 'mezcla'), fc.integer({ min: 1, max: 400 }), fc.nat()], {
  numRuns: casos(200),
})('al ordenar listas largas, también', (algoritmo, n, semilla) => {
  const cual = { algoritmo, entrada: 'al-azar', semilla } as const;
  expect(contar(cual, n)).toBeGreaterThanOrEqual(suelo(cual, n));
  expect(contar(cual, n)).toBeLessThanOrEqual(tope(cual, n));
});

test.prop([fc.integer({ min: 2, max: 400 }), fc.nat()])(
  'a la inserción nada le viene peor que la lista al revés, ni mejor que en orden',
  (n, semilla) => {
    const con = (entrada: Prueba['entrada']): number =>
      contar({ algoritmo: 'insercion', entrada, semilla }, n);
    expect(con('al-azar')).toBeLessThanOrEqual(con('al-reves'));
    expect(con('al-azar')).toBeGreaterThanOrEqual(con('en-orden'));
  },
);
