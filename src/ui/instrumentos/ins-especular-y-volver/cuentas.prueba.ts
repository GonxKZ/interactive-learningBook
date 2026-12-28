import { describe, expect, it } from 'vitest';
import type { Clase } from '#dominio/instrumentos/ins-especular-y-volver/apunte.ts';
import { mesaDeEspecularYVolver } from '#dominio/instrumentos/ins-especular-y-volver/instrumento.ts';
import { gastado, motor } from '#dominio/instrumentos/ins-especular-y-volver/motor.ts';
import { puntosDe, topeDe } from './cuentas.ts';

const trasLlamar = (umbral: number, ...clases: readonly Clase[]) =>
  clases.reduce(
    (estado, clase) => motor.reducir(estado, { tipo: 'llama', clase }).estado,
    motor.iniciar({ cola: [], umbral }),
  );

describe('el camino de lo gastado', () => {
  it('sale de cero y sube diez pasos con cada llamada interpretada', () => {
    expect(puntosDe(trasLlamar(9, 'entero', 'decimal').historia)).toEqual([
      [0, 0],
      [1, 10],
      [2, 20],
    ]);
    expect(puntosDe([])).toEqual([[0, 0]]);
  });

  it('sube de golpe al compilar, después de la llamada, y al volver, antes de ella', () => {
    expect(puntosDe(trasLlamar(2, 'entero', 'entero', 'entero', 'texto').historia)).toEqual([
      [0, 0],
      [1, 10],
      [2, 20],
      [2, 80],
      [3, 82],
      [3, 102],
      [4, 112],
    ]);
  });
});

describe('el eje de los pasos', () => {
  it('tiene sitio para lo que se gasta en las escenas del libro, y con cualquier número de los que se pueden elegir', () => {
    for (const { id, configuracion } of mesaDeEspecularYVolver.escenarios) {
      const { cola, umbral } = configuracion;
      const numeros = id === 'elige-el-umbral' ? Array.from({ length: 12 }, (_, i) => i + 1) : [umbral];
      for (const numero of numeros)
        expect(gastado(trasLlamar(numero, ...cola))).toBeLessThanOrEqual(topeDe(cola.length));
    }
  });
});
