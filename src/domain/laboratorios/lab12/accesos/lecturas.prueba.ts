import { describe, expect, it } from 'vitest';
import { crearAzar } from '#dominio/azar/azar.ts';
import { BYTES_DEL_MODELO, CAMPOS, peticionesDe, rechazo, rechazoDeWarps } from './lecturas.ts';
import type { Ancho, Lectura } from './lecturas.ts';

const paso = (elementos: number, bytes: Ancho = 4, desplazamiento = 0): Lectura => ({
  tipo: 'paso',
  paso: elementos,
  bytes,
  desplazamiento,
});
const particulas = (disposicion: 'structs' | 'vectores', campos: number): Lectura => ({
  tipo: 'particulas',
  disposicion,
  campos,
});
const pedir = (lectura: Lectura, warps = 1) => peticionesDe(lectura, warps, crearAzar(1)).peticiones;
const primeras = (lectura: Lectura, warps = 1): number[][] =>
  pedir(lectura, warps).map(({ direcciones }) => direcciones.slice(0, 3));

describe('las direcciones de una lectura', () => {
  it('con paso, el hilo i lee el elemento i·paso, y el warp 1 sigue donde acaba el 0', () => {
    expect(primeras(paso(1), 2)).toEqual([
      [0, 4, 8],
      [128, 132, 136],
    ]);
    expect(primeras(paso(3, 8, 16), 2)).toEqual([
      [16, 40, 64],
      [784, 808, 832],
    ]);
    expect(primeras(paso(0, 16, 32))).toEqual([[32, 32, 32]]);
    expect(pedir(paso(2, 8), 2).map(({ warp, campo, bytes }) => [warp, campo, bytes])).toEqual([
      [0, null, 8],
      [1, null, 8],
    ]);
  });

  it('en structs, los campos de una partícula están seguidos', () => {
    expect(primeras(particulas('structs', 2))).toEqual([
      [0, 32, 64],
      [4, 36, 68],
    ]);
  });

  it('en vectores, cada campo tiene el suyo, y empieza al principio de una línea', () => {
    expect(primeras(particulas('vectores', 2))).toEqual([
      [0, 4, 8],
      [128, 132, 136],
    ]);
    const conTresWarps = pedir(particulas('vectores', 3), 3);
    expect(conTresWarps.map(({ warp, campo, bytes }) => [warp, campo, bytes])).toEqual(
      [0, 1, 2].flatMap((warp) => ['x', 'y', 'z'].map((campo) => [warp, campo, 4])),
    );
    expect(conTresWarps[4]?.direcciones[0]).toBe(384 + 128);
  });

  it('al azar, cada carril lee una palabra de la tabla y la semilla avanza', () => {
    const lectura: Lectura = { tipo: 'azar', kibibytes: 1 };
    const una = peticionesDe(lectura, 2, crearAzar(5));
    const direcciones = una.peticiones.flatMap((peticion) => peticion.direcciones);
    expect(direcciones).toHaveLength(64);
    expect(direcciones.every((direccion) => direccion % 4 === 0 && direccion >= 0 && direccion < 1024)).toBe(
      true,
    );
    expect(Math.max(...direcciones)).toBeGreaterThan(900);
    expect(una.peticiones.map(({ warp, campo, bytes }) => [warp, campo, bytes])).toEqual([
      [0, null, 4],
      [1, null, 4],
    ]);
    expect(peticionesDe(lectura, 2, crearAzar(5))).toEqual(una);
    expect(peticionesDe(lectura, 2, una.azar).peticiones).not.toEqual(una.peticiones);
  });

  it('rechaza lo que no se puede leer y dice qué cambiar', () => {
    expect(rechazo(paso(0))).toBeNull();
    expect(rechazo(paso(64, 16, 112))).toBeNull();
    expect(rechazo(paso(65))).toBe('El paso va de 0 a 64 elementos.');
    expect(rechazo(paso(-1))).toBe('El paso va de 0 a 64 elementos.');
    expect(rechazo(paso(1.5))).toBe('El paso va de 0 a 64 elementos.');
    expect(rechazo(paso(1, 4, 128))).toBe('El desplazamiento va de 0 a 127 bytes.');
    expect(rechazo(paso(1, 4, -4))).toBe('El desplazamiento va de 0 a 127 bytes.');
    expect(rechazo(paso(1, 4, 124))).toBeNull();
    expect(rechazo(paso(1, 8, 4))).toMatch(/^Una carga de 8 bytes tiene que empezar en un múltiplo de 8/u);
    expect(rechazo(particulas('structs', 1))).toBeNull();
    expect(rechazo(particulas('structs', CAMPOS.length))).toBeNull();
    expect(rechazo(particulas('structs', 0))).toBe('Cada partícula tiene 8 campos: se leen de 1 a 8.');
    expect(rechazo(particulas('vectores', 9))).toBe('Cada partícula tiene 8 campos: se leen de 1 a 8.');
    expect(rechazo({ tipo: 'azar', kibibytes: 1 })).toBeNull();
    expect(rechazo({ tipo: 'azar', kibibytes: 64 })).toBeNull();
    expect(rechazo({ tipo: 'azar', kibibytes: 65 })).toBe('La tabla mide de 1 a 64 KiB.');
    expect([0, 1, 4, 5].map(rechazoDeWarps)).toEqual([
      'El modelo lee con 1 a 4 warps.',
      null,
      null,
      'El modelo lee con 1 a 4 warps.',
    ]);
  });

  it('ninguna lectura válida se sale de la memoria del modelo', () => {
    const extremos: Lectura[] = [
      paso(64, 16, 112),
      particulas('structs', 8),
      particulas('vectores', 8),
      { tipo: 'azar', kibibytes: 64 },
    ];
    for (const lectura of extremos) {
      expect(rechazo(lectura)).toBeNull();
      const ultimo = Math.max(...pedir(lectura, 4).flatMap(({ direcciones }) => direcciones));
      expect(ultimo).toBeLessThan(BYTES_DEL_MODELO);
    }
  });
});
