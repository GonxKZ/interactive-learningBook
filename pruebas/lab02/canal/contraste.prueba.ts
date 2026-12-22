import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SEMILLA, compararCaso } from './contrastar.ts';
import { CUADROS, diferenciasDelCuadro } from './cuadros.ts';

const Resumen = z.object({
  semilla: z.number(),
  casos: z.number(),
  combinacionesDelCauce: z.number(),
  distintos: z.array(z.string()),
  cuadros: z.array(z.object({ fuente: z.string(), celdas: z.number(), diferencias: z.array(z.string()) })),
});

describe('la mesa `canal` frente a lo que no hemos escrito nosotros', () => {
  const resumen = Resumen.parse(
    JSON.parse(readFileSync(new URL('./resultados.json', import.meta.url), 'utf8')),
  );

  it('el último contraste completo no encontró diferencias', () => {
    expect(resumen).toMatchObject({ semilla: SEMILLA, combinacionesDelCauce: 48, distintos: [] });
    expect(resumen.casos).toBeGreaterThanOrEqual(1000);
    expect(resumen.cuadros.map(({ fuente }) => fuente)).toEqual(CUADROS.map(({ fuente }) => fuente));
  });

  it('en cada combinación del cauce, dos programas al azar acaban como en el otro intérprete', () => {
    for (let indice = 0; indice < 96; indice += 1)
      expect([indice, ...compararCaso(SEMILLA, indice).diferencias]).toEqual([indice]);
  });

  it.each(CUADROS)('$fuente', (cuadro) => {
    expect(diferenciasDelCuadro(cuadro)).toEqual([]);
  });
});
