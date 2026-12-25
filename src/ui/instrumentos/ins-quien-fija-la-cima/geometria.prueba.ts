import { expect, test } from 'vitest';
import type { Trozo } from '#dominio/instrumentos/ins-quien-fija-la-cima/motor.ts';
import { aEscala, ALTURA, banderinesDe } from './geometria.ts';

const trozo = (en: number, mide: number): Trozo => ({ en, mide, uso: { tipo: 'hueco' } });

test('los finos llevan banderín, y los que están pegados se apilan', () => {
  // Como acaba la primera historia: el guardado en el fondo, el hueco grande y las tablas encima de todo.
  const suelto = banderinesDe([trozo(0, 32), trozo(32, 240_064), trozo(240_096, 768)]);
  expect(suelto.map(({ trozo: { en }, encimaDe }) => [en, encimaDe])).toEqual([
    [0, 0],
    [240_096, 0],
  ]);
  const juntos = banderinesDe([trozo(0, 32), trozo(32, 768), trozo(800, 60_016), trozo(60_816, 1008)]);
  expect(juntos.map(({ trozo: { en }, encimaDe }) => [en, encimaDe])).toEqual([
    [0, 0],
    [32, 1],
    [60_816, 0],
  ]);
});

test('la escala va del suelo al techo y no se sale', () => {
  expect(aEscala(0)).toBe(0);
  expect(aEscala(ALTURA / 4)).toBe(0.25);
  expect(aEscala(2 * ALTURA)).toBe(1);
});
