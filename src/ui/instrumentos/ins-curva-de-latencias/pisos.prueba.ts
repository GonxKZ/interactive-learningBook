import { describe, expect, it } from 'vitest';
import { mesaDeLaCurva } from '#dominio/instrumentos/ins-curva-de-latencias/instrumento.ts';
import { TAMANOS, motor } from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-curva-de-latencias/motor.ts';
import { curvasDe, deCadaCien, pisosDe } from './pisos.ts';

const escena = (cual: string) => {
  const suya = mesaDeLaCurva.escenarios.find(({ id }) => id === cual);
  if (suya === undefined) throw new Error(`No hay ninguna escena «${cual}»`);
  return suya;
};
/** La máquina de una escena, con la lista medida hasta un tamaño. */
const medida = (cual: string, hasta: number): Estado =>
  TAMANOS.filter((kib) => kib <= hasta).reduce(
    (estado, kib) => motor.reducir(estado, { tipo: 'medir', kib }).estado,
    motor.iniciar(escena(cual).configuracion),
  );

describe('de cada cien', () => {
  it.each([
    [0, '0 %'],
    [0.004, '<1 %'],
    [0.41, '41 %'],
    [0.996, '>99 %'],
    [1, '100 %'],
  ])('%d son %s', (parte, escrito) => {
    expect(deCadaCien(parte)).toBe(escrito);
  });
});

it('entre todos los sitios sirven la lista entera', () => {
  const sirven = pisosDe(medida('dos-paginas', 1024)).map(({ sirve }) => sirve ?? 0);
  expect(sirven.reduce((suma, uno) => suma + uno, 0)).toBeCloseTo(1);
});

it('las dos historias se dibujan hasta el mismo tamaño, y se separan al acabarse las traducciones', () => {
  const [esta, otra] = curvasDe('dos-paginas', medida('dos-paginas', 1024));
  expect(esta?.puntos.map(([kib]) => kib)).toEqual(otra?.puntos.map(([kib]) => kib));
  const distintos = esta?.puntos
    .filter(([, ciclos], i) => ciclos !== otra?.puntos[i]?.[1])
    .map(([kib]) => kib);
  expect(distintos).toEqual([512, 1024]);
});
