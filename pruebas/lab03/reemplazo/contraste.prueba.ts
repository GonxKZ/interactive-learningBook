/**
 * Contraste de `lab03/reemplazo` con lo que no hemos escrito nosotros: las figuras de OSTEP y el
 * simulador que acompaña al libro. `generar.ts` hace la comparación completa; aquí se repite una parte
 * sin necesitar Python.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { comparar } from './comparar.ts';

const resultados = z
  .object({
    herramienta: z.object({ python: z.string(), simuladorDeOstep: z.string() }),
    listas: z.int(),
    comparaciones: z.int(),
    diferencias: z.int(),
    listasQueEmpeoranConUnMarcoMas: z.object({ fifo: z.int(), lru: z.int(), optima: z.int() }),
    muestra: z.array(z.string()),
  })
  .parse(JSON.parse(readFileSync(resolve(import.meta.dirname, 'resultados.json'), 'utf8')));

describe('las figuras de OSTEP, capítulo 22, copiadas a mano: aciertos y fallos, qué sale y qué queda', () => {
  it.each([
    ['la óptima, figura 22.1', 'optima|3|4|1|1|A:0,1,2,0,1,3,0,3,1,2,1|FFFAAFAAAFA|A2,A3|0|A0,A1,A2|'],
    ['FIFO, figura 22.2', 'fifo|3|4|1|1|A:0,1,2,0,1,3,0,3,1,2,1|FFFAAFFAFFA|A0,A1,A2,A3|0|A0,A1,A2|'],
    ['LRU, figura 22.5', 'lru|3|4|1|1|A:0,1,2,0,1,3,0,3,1,2,1|FFFAAFAAAFA|A2,A0|0|A1,A2,A3|'],
  ])('%s', (_, figura) => {
    const { esperado, obtenido } = comparar(figura);
    expect(obtenido).toBe(esperado);
  });
});

describe('el simulador de OSTEP', () => {
  it('no encontró ninguna diferencia con el motor en la comparación completa', () => {
    expect(resultados.diferencias).toBe(0);
    expect(resultados.comparaciones).toBe(6 * resultados.listas);
  });

  it('nunca falla más con un marco de más si la política es LRU o la óptima, y con FIFO a veces sí', () => {
    const { fifo, lru, optima } = resultados.listasQueEmpeoranConUnMarcoMas;
    expect([lru, optima]).toEqual([0, 0]);
    expect(fifo).toBeGreaterThan(0);
  });

  it('coincide con el motor en las comparaciones guardadas', () => {
    expect(resultados.muestra).toHaveLength(600);
    for (const linea of resultados.muestra) {
      const { esperado, obtenido } = comparar(linea);
      expect(obtenido, linea).toBe(esperado);
    }
  });
});
