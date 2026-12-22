import { describe, expect, it } from 'vitest';
import { crearBufer, huellaTras, particulasDelBufer } from './bufer.ts';
import { avanzarPasos, crearEstadoInicial } from './modelo.ts';

describe('el modelo sobre memoria plana', () => {
  it('copia la caja tal como está, también a mitad de camino', () => {
    const caja = avanzarPasos(crearEstadoInicial(40, 7), 3);
    const bufer = crearBufer(caja);
    expect(particulasDelBufer(bufer)).toEqual(caja.particulas);
    expect(bufer).toMatchObject({ cuantas: 40, semilla: 7, paso: 3, lado: caja.lado, celdasPorLado: 3 });
  });

  // Las huellas las escribió ejemplos/particulas/modelo/particulas.c.
  it.each([
    [1, 10, 2026, '07b1d332a2fe27377236426693c78d7a4d7824f56278ec6002997c9946f9ee7b'],
    [4096, 100, 2026, 'a9045e7c602e54024c5229d7d4fa7b1d3642f290700b121ddb4d8e64fb687472'],
  ])('%i partículas y %i pasos con la semilla %i dan la huella de C', (cuantas, pasos, semilla, huella) => {
    expect(huellaTras(cuantas, pasos, semilla)).toBe(huella);
  });

  it('no admite un número de pasos negativo', () => {
    expect(() => huellaTras(4, -1, 0)).toThrow(RangeError);
  });
});
