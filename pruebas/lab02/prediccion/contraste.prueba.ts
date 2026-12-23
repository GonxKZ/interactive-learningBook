import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { PREDICTORES_CONTRASTADOS, nombreDe, pasarTraza } from './predictores.ts';

const leer = (nombre: string): unknown => JSON.parse(readFileSync(new URL(nombre, import.meta.url), 'utf8'));

const Resumen = z.object({
  diferencias: z.number(),
  programas: z.array(
    z.object({
      saltos: z.number(),
      predictores: z.array(z.object({ predictor: z.string(), coincide: z.boolean() })),
      cachegrind: z.object({ coincide: z.boolean() }),
    }),
  ),
});
const Corta = z.object({
  sitios: z.array(z.tuple([z.number(), z.number()])),
  pasos: z.string(),
  respuestas: z.array(z.object({ saltos: z.number(), fallos: z.number(), huella: z.string() })),
});

describe('la mesa `prediccion` frente a lo que no hemos escrito nosotros', () => {
  it('el último contraste completo pasó tres trazas de más de un millón de saltos sin diferencias', () => {
    const { diferencias, programas } = Resumen.parse(leer('./resultados.json'));
    expect(diferencias).toBe(0);
    expect(programas).toHaveLength(3);
    for (const { saltos, predictores, cachegrind } of programas) {
      expect(saltos).toBeGreaterThan(1_000_000);
      expect(predictores.map(({ predictor }) => predictor)).toEqual(PREDICTORES_CONTRASTADOS.map(nombreDe));
      expect(predictores.every(({ coincide }) => coincide)).toBe(true);
      expect(cachegrind.coincide).toBe(true);
    }
  });

  const { sitios, pasos, respuestas } = Corta.parse(leer('./traza-corta.json'));
  const traza = pasos.split(' ').flatMap((paso) => {
    const [pc = 0, destino = 0] = sitios[Number.parseInt(paso.slice(0, -1), 36)] ?? [];
    return [pc, destino + (paso.endsWith('S') ? 2 ** 31 : 0)];
  });

  it.each(
    PREDICTORES_CONTRASTADOS.map((predictor, orden) => ({ nombre: nombreDe(predictor), predictor, orden })),
  )('$nombre apuesta lo mismo que la referencia en 3000 saltos reales', ({ predictor, orden }) => {
    expect(pasarTraza(predictor, traza)).toEqual(respuestas[orden]);
  });
});
