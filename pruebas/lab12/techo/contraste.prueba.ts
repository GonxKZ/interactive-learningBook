/**
 * Los techos contra lo que hizo cada programa en la GPU. Los tiempos están en `medido.json`, que escribe
 * `contrastar.ts` en la máquina del libro: esta prueba no necesita la GPU.
 *
 * De cada programa la mesa guarda qué parte de su techo alcanzó, y coloca su punto a esa parte del techo que tendría con
 * los relojes de `NORMAL`. Lo que se mide es el tiempo: los bytes y las operaciones están contados en el código.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ALCANZA, NORMAL, TEJADOS } from '#dominio/laboratorios/lab12/techo/medidas.ts';
import { CABEN, gastoDe } from '#dominio/laboratorios/lab12/techo/programa.ts';
import { techoDe } from '#dominio/laboratorios/lab12/techo/tejados.ts';
import { huella } from '../comun/gpu.ts';
import { CASOS } from './casos.ts';
import { cercaDe, mediana, repeticionesDe } from './repeticiones.ts';

const medido = z
  .object({
    huella: z.string(),
    dentro: z.object({
      huella: z.string(),
      caben: z.record(z.string(), z.number()),
      compartida: z.record(z.string(), z.number()),
      unidades: z.record(z.string(), z.number()),
    }),
    casos: z.array(
      z.object({
        clave: z.string(),
        ritmos: z.array(z.number()),
        mhz: z.array(z.number()),
        memoria: z.array(z.number()),
      }),
    ),
  })
  .parse(JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8')));

const LECTURA = Math.max(...medido.casos.flatMap(({ memoria }) => memoria));

/** Qué parte de su techo alcanzó cada programa en cada repetición, con los relojes que llevaba. */
const partes = CASOS.map(({ clave, programa }, i) => {
  const suyo = medido.casos[i] ?? { ritmos: [], mhz: [], memoria: [] };
  return {
    clave,
    programa,
    alcanza: cercaDe(repeticionesDe(suyo, LECTURA), NORMAL.mhz).map(
      ({ ritmo, mhz, escalon }) =>
        ritmo / techoDe(programa, TEJADOS, { mhz, memoria: NORMAL.memoria * escalon }).ritmo,
    ),
  };
});

/** Lo que alcanzó cada uno en su mejor repetición. */
const mejores = (cuales: typeof partes): number[] => cuales.map(({ alcanza }) => Math.max(...alcanza));

describe('la mesa del tejado contra la GPU', () => {
  it('compara los programas que se midieron, y no otros', () => {
    expect(huella(new URL('./techo.cu', import.meta.url))).toBe(medido.huella);
    expect(medido.casos.map(({ clave }) => clave)).toEqual(CASOS.map(({ clave }) => clave));
    expect(partes.every(({ alcanza }) => alcanza.length > 0)).toBe(true);
  });

  it('de cada programa se guarda la parte de su techo que alcanzó', () => {
    for (const { clave, alcanza } of partes) expect(ALCANZA[clave]).toBeCloseTo(Math.max(...alcanza), 3);
  });

  it('ningún programa pasa de su techo', () => {
    expect(Math.max(...mejores(partes))).toBeLessThan(1.001);
  });

  it('el techo de la memoria es lo que da al leerla, y no llega a lo que permite su reloj', () => {
    expect(NORMAL.memoria).toBe(LECTURA);
    const leyendo = CASOS.flatMap(({ programa }, i) => {
      const suyo = medido.casos[i];
      if (suyo === undefined || programa.nombre !== 'cuentas' || programa.sitio !== 'memoria') return [];
      return suyo.ritmos.map((ritmo) => ritmo * gastoDe(programa).memoria);
    });
    // Los programas que solo leen se quedan a menos de un 1 % de la lectura de control.
    expect(Math.max(...leyendo) / NORMAL.memoria).toBeGreaterThan(0.99);
    expect(Math.max(...leyendo) / NORMAL.memoria).toBeLessThan(1.001);
    // 8001 MHz, dos bits por ciclo y 128 hilos, según `nvmlDeviceGetMaxClockInfo` y `nvmlDeviceGetMemoryBusWidth`.
    expect(NORMAL.memoria).toBeLessThan((8001 * 2 * 128) / 8 / 1000);
  });

  it('las cifras se dan al reloj de la mitad de las medidas', () => {
    expect(NORMAL.mhz).toBe(mediana(medido.casos.flatMap(({ mhz }) => mhz)));
  });

  it('dentro de un SM: las teselas que caben, y lo que dan la compartida y las unidades', () => {
    const { dentro } = medido;
    expect(dentro.huella).toBe(huella(new URL('./dentro.cu', import.meta.url)));
    expect(dentro.caben).toEqual(CABEN);
    const { 4: deCuatro = 0, 8: deOcho = 0, 16: deDieciseis = 0 } = dentro.compartida;
    expect(TEJADOS.l1[4]).toBe(deCuatro);
    expect(deCuatro / deOcho).toBeCloseTo(0.5, 1);
    expect(deDieciseis / deOcho).toBeCloseTo(1, 1);
    // 36 SM con 128 unidades, y dos operaciones por FMA. Una FMA tarda lo mismo que una suma: salen el doble.
    const { 'float suma': suma = 0, 'float fma': fma = 0 } = dentro.unidades;
    expect(TEJADOS.unidades.float).toEqual({ suma, fma });
    expect(fma / (36 * 128 * 2)).toBeGreaterThan(0.95);
    expect(fma / suma).toBeCloseTo(2, 1);
  });

  it('los que chocan con la memoria se quedan pegados a su techo', () => {
    const contraLaMemoria = partes.filter(
      ({ programa }) =>
        (programa.nombre === 'cuentas' && programa.sitio === 'memoria' && programa.cuentas <= 64) ||
        (programa.nombre === 'matriz-matriz' && programa.orden === 'disperso' && programa.tesela === 32),
    );
    const suyas = mejores(
      contraLaMemoria.filter(({ programa }) => techoDe(programa, TEJADOS, NORMAL).recurso === 'memoria'),
    );
    expect(suyas.length).toBeGreaterThan(15);
    expect(Math.min(...suyas)).toBeGreaterThan(0.9);
    // Las de 64 y las de 128 comparten algún panel. Lo que ahorran está calculado como si fueran todas al paso.
    const comparten = partes.filter(({ clave }) => /^matriz-matriz (?:64|128) disperso$/u.test(clave));
    expect(comparten).toHaveLength(2);
    expect(Math.min(...mejores(comparten))).toBeGreaterThan(0.85);
  });

  it('las teselas de 16 van pegadas a la mitad de la L1, que es lo que da de 4 en 4 bytes', () => {
    const suyas = partes.filter(({ clave }) => /^matriz-matriz 16 (?:filas|cuadro)$/u.test(clave));
    expect(suyas.map(({ programa }) => techoDe(programa, TEJADOS, NORMAL).recurso)).toEqual(['l1', 'l1']);
    expect(Math.min(...mejores(suyas))).toBeGreaterThan(0.9);
  });

  it('cerca de la esquina no llegan, y la ficha lo dice', () => {
    const enLaEsquina = partes.filter(({ clave }) =>
      ['cuentas float fma 4 l1', 'cuentas float suma 4 l1'].includes(clave),
    );
    for (const parte of mejores(enLaEsquina)) expect(parte).toBeLessThan(0.8);
  });
});
