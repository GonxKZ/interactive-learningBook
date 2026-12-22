/**
 * Lo que CUDA deja sin definir y la RTX 4070 hace siempre igual, frente a lo que hace la mesa. Lo medido está en
 * `orden.json`, que escribe `orden.ts`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mesaDeSimt } from '#dominio/laboratorios/lab12/simt/mesa.ts';
import { huella } from '../comun/gpu.ts';
import { ejecutarModelo } from './casos.ts';

const pareja = z.tuple([z.number(), z.number()]);
const trio = z.tuple([z.number(), z.number(), z.number()]);
const medido = z
  .object({
    huella: z.string(),
    /** En cuántos sitios quedó lo del carril más bajo, y en cuántos no. */
    choques: z.object({ global: pareja, compartida: pareja }),
    /** En cuántos lanzamientos fueron por orden de carril, y en cuántos no. */
    atomicos: pareja,
    /** En cuántos empezó la rama con menos carriles, en cuántos la otra y en cuántos se mezclaron. */
    ramas: z.object({ 'sin-nada': trio, 'con-atomico': trio, 'lee-volatil': trio, 'escribe-volatil': trio }),
    /** Ciclos de `vueltas`: todos dan 12, uno da 12 y los demás 2, y cada uno las suyas. */
    vueltas: trio,
  })
  .parse(JSON.parse(readFileSync(new URL('./orden.json', import.meta.url), 'utf8')));

const NADA = Array.from({ length: 32 }, () => 0);
const ficha = mesaDeSimt.ficha.omite.join(' ');

function modelo(cuerpo: string, b = 'int') {
  const fuente = `__global__ void f(int *a, ${b} *b) { int i = threadIdx.x; ${cuerpo} }`;
  return ejecutarModelo({ nombre: 'f', fuente, global: [NADA, NADA] }, 'por-hilo').final;
}

describe('lo que CUDA no promete, en la RTX 4070 y en la mesa', () => {
  it('lo medido es del programa que hay ahora en el repositorio', () => {
    expect(huella(new URL('./orden.cu', import.meta.url))).toBe(medido.huella);
  });

  it('si varios carriles escriben en el mismo sitio, queda el del número más bajo', () => {
    for (const [bajo, otro] of [medido.choques.global, medido.choques.compartida]) {
      expect(bajo).toBeGreaterThan(1000);
      expect(otro).toBe(0);
    }
    expect(modelo('if (i % 8 > 2) a[i % 4] = i;').global[0]?.slice(0, 4)).toEqual([4, 5, 6, 3]);
  });

  it('los atómicos de un warp van por orden de carril', () => {
    expect(medido.atomicos).toEqual([400, 0]);
    const { global } = modelo('if (i % 3 == 0) b[i] = atomicAdd(&a[0], 1) + 1;');
    expect(global[1]?.filter((vio) => vio > 0)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('va antes la rama con menos carriles, la que cumple la condición o la que no', () => {
    for (const [menos, mas] of Object.values(medido.ramas)) {
      expect(menos).toBeGreaterThan(300);
      expect(mas).toBe(0);
    }
    // Quien llega antes al contador es quien va antes.
    const primeros = (condicion: string): readonly number[] =>
      modelo(
        `if (${condicion}) b[i] = atomicAdd(&a[0], 1); else b[i] = atomicAdd(&a[0], 1);`,
      ).global[1]?.flatMap((turno, carril) => (turno < 3 ? [carril] : [])) ?? [];
    expect(primeros('i < 3')).toEqual([0, 1, 2]);
    expect(primeros('i >= 3')).toEqual([0, 1, 2]);
  });

  it('una rama acaba antes de que empiece la otra, salvo con un atómico o un vector `volatile` en el bucle', () => {
    expect(medido.ramas['sin-nada'][2]).toBe(0);
    expect(medido.ramas['con-atomico'][2]).toBe(medido.ramas['con-atomico'][0]);
    expect(medido.ramas['lee-volatil'][2]).toBe(medido.ramas['lee-volatil'][0]);
    expect(medido.ramas['escribe-volatil'][2]).toBe(medido.ramas['escribe-volatil'][0]);
    // La rama de los tres primeros guarda en qué va la otra cuando ella acaba.
    const alAcabar = (vuelta: string, b?: string): number =>
      modelo(
        `if (i < 3) { for (int k = 0; k < 4; k++) { ${vuelta} } a[1] = a[2]; } else { for (int k = 0; k < 4; k++) { a[2] = k + 1; ${vuelta} } }`,
        b,
      ).global[0]?.[1] ?? Number.NaN;
    expect(alAcabar('a[3] = k;')).toBe(0);
    expect(alAcabar('atomicAdd(&a[0], 1);')).toBeGreaterThan(0);
    expect(alAcabar('a[3] = b[0];', 'volatile int')).toBeGreaterThan(0);
    expect(alAcabar('b[0] = k;', 'volatile int')).toBeGreaterThan(0);
  });

  it('la ficha dice cuánto cuesta separarse en `vueltas`', () => {
    const [todos, uno, cada] = medido.vueltas;
    const [, deUno = Number.NaN, deCada = Number.NaN] =
      /unos (\d+) ciclos más[^.]*, y unos (\d+) más/u.exec(ficha)?.map(Number) ?? [];
    expect(Math.abs(uno - todos - deUno)).toBeLessThan(10);
    expect(Math.abs(cada - todos - deCada)).toBeLessThan(10);
  });
});
