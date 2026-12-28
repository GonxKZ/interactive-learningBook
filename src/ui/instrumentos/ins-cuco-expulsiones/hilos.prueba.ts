import { expect, test } from 'vitest';
import { mesaDelCuco } from '#dominio/instrumentos/ins-cuco-expulsiones/instrumento.ts';
import { enElAireDe, hilosDe } from './hilos.ts';

const { motor } = mesaDelCuco;
const quieto = motor.iniciar({ casillas: 10, dentro: [11, 21, 53], guion: [] });

test('el hilo va de una casilla a la otra, y apunta a la que no ocupa', () => {
  // La 21 echó a la 11, que está ahora en la segunda tabla.
  const [la21, , la11] = hilosDe(quieto);
  expect(la21).toEqual({
    clave: 21,
    hacia: { tabla: 1, casilla: 2 },
    ...{ arriba: 1.5, abajo: 2.5, delGrupo: true },
  });
  expect(la11).toMatchObject({ clave: 11, hacia: { tabla: 0, casilla: 1 }, arriba: 1.5, abajo: 1.5 });
});

test('solo se marcan los hilos del grupo del que se habla', () => {
  expect(hilosDe(quieto).map(({ clave, delGrupo }) => [clave, delGrupo])).toEqual([
    [21, true],
    [53, false],
    [11, true],
  ]);
});

test('la que está en el aire va por su hilo, más cerca de la tabla a la que va', () => {
  expect(enElAireDe(quieto)).toBeNull();
  const llega = motor.reducir(quieto, { tipo: 'meter', clave: 31 }).estado;
  expect(enElAireDe(llega)?.x).toBeCloseTo(1.5 + 0.42 * 2);
  expect(enElAireDe(llega)?.y).toBe(0.42);
  const echada = motor.reducir(llega, { tipo: 'posar' }).estado;
  // Sale la 21 y va a la casilla 2 de la segunda tabla.
  expect(enElAireDe(echada)?.x).toBeCloseTo(1.5 + 0.58);
  expect(hilosDe(echada).at(-1)).toMatchObject({ clave: 21, hacia: { tabla: 1, casilla: 2 } });
});
