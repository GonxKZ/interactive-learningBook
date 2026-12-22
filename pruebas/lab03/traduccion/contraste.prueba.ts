/**
 * Contraste de la mesa de traducción con un procesador de verdad y con un segundo traductor.
 *
 * `resultados.json` lo escribe `generar.ts`. Aquí se vuelve a pasar por el motor una muestra de lo que
 * contestaron, y se comprueba que el contraste entero acabó sin diferencias.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { IDS_DE_ARQUITECTURA } from '#dominio/laboratorios/lab03/traduccion/arquitecturas.ts';
import {
  configurar,
  motorDeTraduccion as motor,
  type OrdenDeAcceso,
} from '#dominio/laboratorios/lab03/traduccion/motor.ts';
import { comparar } from './comparar.ts';

const leer = (archivo: string): string => readFileSync(join(import.meta.dirname, archivo), 'utf8');

const esquema = z.object({
  procesador: z.string(),
  traduccionVieja: z.object({ veces: z.number(), conLaVieja: z.number(), conLaNuevaTrasInvlpg: z.number() }),
  resultados: z.array(
    z.object({
      nombre: z.string(),
      arquitectura: z.enum(IDS_DE_ARQUITECTURA),
      accesos: z.number(),
      llegan: z.number(),
      lineas: z.number(),
      diferencias: z.number(),
      muestra: z.array(z.object({ antes: z.string(), accesos: z.array(z.string()), despues: z.string() })),
    }),
  ),
});
const { resultados, traduccionVieja } = esquema.parse(JSON.parse(leer('resultados.json')));

const ATAJOS = [
  ['sin atajos', { tlb1: 0, tlb2: 0, cacheDeNiveles: 0 }],
  ['con dos TLB y la caché de niveles', { tlb1: 4, tlb2: 8, cacheDeNiveles: 4 }],
  ['con una TLB de una entrada', { tlb1: 1, tlb2: 0, cacheDeNiveles: 0 }],
] as const;

describe.each(resultados)('$nombre', ({ arquitectura, accesos, llegan, diferencias, muestra }) => {
  it('el contraste entero acabó sin diferencias, con aciertos y con fallos', () => {
    expect(diferencias).toBe(0);
    expect(accesos).toBeGreaterThanOrEqual(1_000_000);
    expect(llegan / accesos).toBeGreaterThan(0.1);
    expect(llegan / accesos).toBeLessThan(0.9);
  });
  it.each(ATAJOS)('la muestra coincide %s', (_, atajos) => {
    const comparados = muestra.map((conjunto) => comparar(arquitectura, conjunto, atajos));
    expect(comparados.flatMap((uno) => uno.diferencias)).toEqual([]);
    expect(comparados.reduce((suma, uno) => suma + uno.accesos, 0)).toBeGreaterThan(200);
  });
});

describe('la comparación', () => {
  const [primero] = resultados;
  const [conjunto] = primero?.muestra ?? [];
  it('se entera de un resultado cambiado y de un bit de acceso cambiado', () => {
    if (primero === undefined || conjunto === undefined) throw new Error('no hay muestra');
    const { accesos, despues } = conjunto;
    const sinAtajos = ATAJOS[0][1];
    const otroAcceso = { ...conjunto, accesos: [`${accesos[0] ?? ''}1`, ...accesos.slice(1)] };
    expect(comparar(primero.arquitectura, otroAcceso, sinAtajos).diferencias).toHaveLength(1);
    const otraLinea = {
      ...conjunto,
      despues: despues.trimEnd().replace(/.$/u, (ultima) => (ultima === '0' ? '1' : '0')),
    };
    expect(comparar(primero.arquitectura, otraLinea, sinAtajos).diferencias).toHaveLength(1);
  });
});

it('un procesador de verdad sigue usando la línea vieja hasta que se borra de la TLB', () => {
  const { veces, conLaVieja, conLaNuevaTrasInvlpg } = traduccionVieja;
  expect(conLaVieja / veces).toBeGreaterThan(0.99);
  expect(conLaNuevaTrasInvlpg).toBe(veces);
});

describe('el alcance de la TLB', () => {
  const medidas = leer('alcance.csv')
    .trim()
    .split('\n')
    .slice(1)
    .map((fila) => {
      const [paginas = 0, pequenas = 0, grandes = 0] = fila.split(',').map(Number);
      return { paginas, sobrecoste: pequenas / grandes - 1 };
    });
  /** Cuánto más tarda la lectura por traducir, en proporción: así no depende de la frecuencia del reloj. */
  const con = (paginas: number): number =>
    medidas.find((medida) => medida.paginas === paginas)?.sobrecoste ?? Number.NaN;

  /** Aciertos en cada TLB durante la segunda vuelta a una lista con un elemento por página. */
  function segundaVuelta(paginas: number): { readonly pequena: number; readonly grande: number } {
    const primera = Array.from({ length: paginas }, (_, i): OrdenDeAcceso => ({
      tipo: 'acceder',
      nucleo: 0,
      direccion: BigInt(i) << 12n,
      clase: 'leer',
      modo: 'usuario',
    }));
    const tabla = (desde: number) =>
      Object.fromEntries(Array.from({ length: 512 }, (_, i) => [i, (BigInt(desde + i) << 12n) | 7n]));
    const ultimas = Array.from(
      { length: Math.ceil(paginas / 512) },
      (_, i) => [0x200 + i, tabla(0x10_0000 + i * 512)] as const,
    );
    let estado = motor.iniciar(
      configurar({
        procesos: [{ nombre: 'A', raiz: 1, identificador: 1 }],
        tablas: { 1: { 0: 0x2007n }, 2: { 0: 0x3007n }, 3: tabla(0x200), ...Object.fromEntries(ultimas) },
        marcos: {},
        nucleos: ['A'],
        guion: [...primera, ...primera],
        tlb1: 72,
        tlb2: 3072,
      }),
    );
    for (const _ of primera) estado = motor.reducir(estado, { tipo: 'orden-entera', nucleo: 0 }).estado;
    const antes = estado.cuentas;
    for (const _ of primera) estado = motor.reducir(estado, { tipo: 'orden-entera', nucleo: 0 }).estado;
    return {
      pequena: estado.cuentas.aciertosEnTlb1 - antes.aciertosEnTlb1,
      grande: estado.cuentas.aciertosEnTlb2 - antes.aciertosEnTlb2,
    };
  }

  it('con las 72 entradas de un Zen 4, el motor deja de acertar en la pequeña donde salta la medida', () => {
    expect(segundaVuelta(72)).toEqual({ pequena: 72, grande: 0 });
    expect(segundaVuelta(74)).toEqual({ pequena: 0, grande: 74 });
    expect(con(72)).toBeLessThan(0.2);
    expect(con(74)).toBeGreaterThan(1.5);
    expect(con(128)).toBeGreaterThan(1.5);
  });
});
