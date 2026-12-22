/**
 * Los techos contra lo que hizo cada programa en la GPU. Los tiempos están en `medido.json`, que escribe
 * `contrastar.ts` en la máquina del libro: esta prueba no necesita la GPU.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ALCANZA, NORMAL, TEJADOS } from '#dominio/laboratorios/lab12/techo/medidas.ts';
import { techoDe } from '#dominio/laboratorios/lab12/techo/tejados.ts';
import { huella } from '../comun/gpu.ts';
import { CASOS } from './casos.ts';
import { repeticionesDe } from './repeticiones.ts';

const medido = z
  .object({
    huella: z.string(),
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
    alcanza: repeticionesDe(suyo, LECTURA).map(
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

  it('los puntos que enseña la mesa son los que se midieron', () => {
    for (const { clave, alcanza } of partes) expect(ALCANZA[clave]).toBeCloseTo(Math.max(...alcanza), 3);
  });

  it('ningún programa pasa de su techo', () => {
    expect(Math.max(...mejores(partes))).toBeLessThan(1.001);
  });

  it('la memoria no da más de lo que permite su reloj', () => {
    // 8001 MHz, dos bits por ciclo y 128 hilos, según `nvmlDeviceGetMaxClockInfo` y `nvmlDeviceGetMemoryBusWidth`.
    expect(NORMAL.memoria).toBeLessThan((8001 * 2 * 128) / 8 / 1000);
    expect(NORMAL.memoria).toBeGreaterThan(240);
  });

  it('los que chocan con la memoria se quedan pegados a su techo', () => {
    const contraLaMemoria = partes.filter(
      ({ programa }) =>
        (programa.nombre === 'cuentas' && programa.sitio === 'memoria' && programa.cuentas <= 64) ||
        (programa.nombre === 'matriz-matriz' && programa.orden === 'disperso' && programa.tesela > 16),
    );
    const suyas = mejores(
      contraLaMemoria.filter(({ programa }) => techoDe(programa, TEJADOS, NORMAL).recurso === 'memoria'),
    );
    expect(suyas.length).toBeGreaterThan(15);
    expect(Math.min(...suyas)).toBeGreaterThan(0.9);
  });

  it('cerca de la esquina no llegan, y la ficha lo dice', () => {
    const enLaEsquina = partes.filter(({ clave }) =>
      ['cuentas float fma 4 l1', 'cuentas float suma 4 l1'].includes(clave),
    );
    for (const parte of mejores(enLaEsquina)) expect(parte).toBeLessThan(0.8);
  });
});
