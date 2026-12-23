import { describe, expect, it } from 'vitest';
import { cadenas, tesela } from './_pruebas/historia.ts';
import { cuentasDe, resumir, ritmoDe, sumarTurnos } from './lanzamiento.ts';
import { PROGRAMAS, claveDe, compilado, encargoDe, existe, repartoDe, trabajoDe } from './programa.ts';
import { TIEMPOS, alFinal } from './turnos.ts';

describe('los kernels de la mesa', () => {
  it('se llaman por lo que hacen y por su tope', () => {
    expect(PROGRAMAS.map(claveDe)).toEqual([
      'cadenas-1',
      'cadenas-2',
      'cadenas-4',
      'cadenas-8',
      'tesela-4',
      'tesela-4-40',
      'tesela-6',
      'tesela-6-40',
      'tesela-8',
      'tesela-8-64',
      'tesela-12',
    ]);
    expect(PROGRAMAS.every(existe)).toBe(true);
    expect(existe(tesela(5))).toBe(false);
    expect(existe(tesela(4, 64))).toBe(false);
    expect(() => compilado(tesela(5))).toThrow('«tesela-5» no está compilado');
  });

  it('todos los de una clase hacen las mismas cuentas', () => {
    expect(PROGRAMAS.map((programa) => cuentasDe({ programa, bloques: 1 }) / 4)).toEqual([
      ...Array.from({ length: 4 }, () => 64),
      ...Array.from({ length: 7 }, () => 576),
    ]);
    expect(cuentasDe({ programa: cadenas(2), bloques: 3 })).toBe(768);
  });

  it('unas cadenas no leen nada, y una tesela lee una fila y una columna', () => {
    expect(trabajoDe(cadenas(4))).toEqual({ filas: 1, columnas: 4, lee: false, derramados: 0, pasos: 16 });
    expect(trabajoDe(tesela(6, 40))).toEqual({ filas: 6, columnas: 6, lee: true, derramados: 15, pasos: 16 });
  });

  it('caben según sus registros', () => {
    expect(repartoDe(tesela(12), 182)).toMatchObject({ bloques: 2, warps: 8 });
    expect(encargoDe(cadenas(1), 41, 12)).toEqual({ trabajo: trabajoDe(cadenas(1)), bloques: 12, caben: 10 });
    // Doce bloques de una tesela gastan 60 de los 100 KiB de memoria compartida: el tope son los registros.
    expect(repartoDe(tesela(4, 40), 40).topes).toEqual(['registros', 'warps']);
  });
});

describe('un lanzamiento', () => {
  it('apunta lo que ha tardado y en qué se han ido los ciclos', () => {
    const puesto = { programa: cadenas(1), registros: 12, bloques: 5 };
    const suyo = resumir(puesto, alFinal(encargoDe(cadenas(1), 12, 5), TIEMPOS));
    expect(suyo).toEqual({
      ...puesto,
      ciclos: 509,
      cuentas: 1280,
      turnos: { lanza: 1280, lectura: 0, cuenta: 756, cola: 0, nadie: 0 },
    });
    expect(ritmoDe(suyo)).toBeCloseTo(2.515, 3);
  });

  it('suma los ciclos de las cuatro partes, cada clase con la suya', () => {
    expect(
      sumarTurnos([
        { lanza: 1, lectura: 2, cuenta: 3, cola: 4, nadie: 5 },
        { lanza: 10, lectura: 20, cuenta: 30, cola: 40, nadie: 50 },
      ]),
    ).toEqual({ lanza: 11, lectura: 22, cuenta: 33, cola: 44, nadie: 55 });
  });
});
