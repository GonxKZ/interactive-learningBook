import { describe, expect, it } from 'vitest';
import { nivelQueLaGuarda, pisada } from './pisada.ts';
import type { Mundo } from './disposicion.ts';

const mundo: Mundo = { cuantas: 1024, semilla: 1, clases: 3, bytesFrios: 0, barajados: false };

describe('las líneas que pisa un fotograma con muchas partículas', () => {
  it('los objetos gastan más de una línea por partícula, y los arrays, menos de media', () => {
    const objetos = pisada('objetos', mundo);
    const campos = pisada('campos', mundo);
    // Un puntero, el puntero a la tabla virtual y los siete números calientes: 44 bytes, y las tres tablas.
    expect(objetos.bytes).toBe(1024 * (8 + 8 + 28) + 3 * 8);
    expect(campos.bytes).toBe(1024 * 28);
    // Los de metralla ocupan 80 bytes con su cabecera, y algunos caen entre dos líneas.
    expect(objetos.lineas).toBeGreaterThan(1024 + 128);
    expect(campos.lineas).toBeLessThan(1024 / 2);
  });

  it('el ECS pasa varias veces por las mismas líneas, y los demás, una', () => {
    const ecs = pisada('ecs', mundo);
    expect(ecs.pedidas).toBeGreaterThan(ecs.lineas * 1.5);
    expect(pisada('tabla', mundo)).toMatchObject({ pedidas: pisada('tabla', mundo).lineas });
  });

  it.each([
    [512, 'L1d'],
    [513, 'L2'],
    [16_384, 'L2'],
    [16_385, 'L3'],
    // La L3 de Zen 4 es exclusiva: lo que ya está en L2 no ocupa sitio en ella.
    [16_384 + 262_144, 'L3'],
    [16_384 + 262_145, 'memoria'],
  ])('%i líneas caben como mucho en %s', (lineas, nivel) => {
    expect(nivelQueLaGuarda(lineas)).toBe(nivel);
  });
});
