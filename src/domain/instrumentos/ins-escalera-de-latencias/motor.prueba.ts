import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaEscalera } from './instrumento.ts';
import { elMasCercano, motor, PELDANOS, tiempoEscrito, vecesEn, vecesEscritas } from './motor.ts';
import type { Estado } from './motor.ts';

const subir = (pasos: number, enSegundos = false): Estado =>
  Array.from({ length: pasos }).reduce<Estado>(
    (estado) => motor.reducir(estado, { tipo: 'seguir' }).estado,
    motor.iniciar({ enSegundos }),
  );
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('la escalera', () => {
  it('enseña los números de la tabla del capítulo', () => {
    expect(PELDANOS.map(({ cpu, gpu }) => [cpu.ns, gpu.ns])).toEqual([
      [1.4, 16],
      [8.1, 110],
      [112, 261],
    ]);
    expect(PELDANOS.map((peldano) => vecesEscritas(vecesEn(peldano)))).toEqual(['11', '14', '2,3']);
  });

  it('un peldaño no dice nada hasta que se llega a él', () => {
    const uno = subir(1);
    expect(valorDe(uno, 'gpu-0')).toBe('L1, 16 ns');
    expect(motor.examinar(uno, 'gpu-1')).toBeNull();
    expect(valorDe(uno, 'cpu')).toBe('sin comparar');
  });

  it('en lo que la GPU lee una casilla, la CPU lee muchas', () => {
    expect([1, 2, 3].map((pasos) => valorDe(subir(pasos), 'lee-cpu'))).toEqual([
      '11 casillas y parte de otra en 16 ns',
      '13 casillas y parte de otra en 110 ns',
      '2 casillas y parte de otra en 261 ns',
    ]);
    expect(valorDe(subir(2), 'lee-gpu')).toBe('una casilla en 110 ns');
  });

  it('al final compara lo que sube cada una', () => {
    const final = subir(4);
    expect(valorDe(final, 'cpu')).toBe('en la memoria tarda 80 veces más');
    expect(valorDe(final, 'gpu')).toBe('en la memoria tarda 16 veces más');
    expect(motor.siguiente(final)).toBeNull();
  });

  it('la L2 de la GPU queda con la memoria de la CPU', () => {
    expect(elMasCercano(110)).toBe(2);
    expect(motor.examinar(subir(4), 'gpu-1')?.relaciones).toEqual([
      expect.objectContaining({ tipo: 'equivale', hacia: 'cpu-2' }),
    ]);
    expect(motor.examinar(subir(4), 'gpu-0')?.relaciones).toEqual([]);
  });
});

describe('con la lectura más corta de un segundo', () => {
  it.each([
    [1.4, '1 s'],
    [8.1, '6 s'],
    [16, '11 s'],
    [84, '1 min'],
    [112, '1 min 20 s'],
    [261, '3 min 6 s'],
  ])('%s ns son %s', (ns, dice) => {
    expect(tiempoEscrito(ns, { enSegundos: true })).toBe(dice);
  });
});

probarMesa(mesaDeLaEscalera);
