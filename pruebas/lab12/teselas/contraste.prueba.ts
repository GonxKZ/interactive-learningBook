/**
 * Los números que trae la mesa `teselas`, uno por uno, frente a los fallos que cuenta cachegrind. Lo contado está
 * en `medido.json`, que escribe `contrastar.ts`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { minimoDeTraidos } from '#dominio/laboratorios/lab12/teselas/cota.ts';
import { MATRICES, cuantos, entero } from '#dominio/laboratorios/lab12/teselas/viajes.ts';
import { huella } from '../comun/gpu.ts';
import { CASOS, huellaDeLosCasos } from './casos.ts';

const medido = z
  .object({
    herramientas: z.object({ valgrind: z.string(), gcc: z.string(), opciones: z.string() }),
    huella: z.string(),
    huellaDeLosCasos: z.string(),
    /** Los de A, los de B y los de C de cada caso. */
    traidos: z.array(z.array(z.number().int().positive()).length(3)),
  })
  .parse(JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8')));

const comparados = CASOS.map(({ programa, sitio }, i) => ({
  quien: `${programa.orden}, teselas de ${programa.tesela}, ${sitio} sitios`,
  lado: programa.lado,
  sitio,
  contados: medido.traidos[i] ?? [],
  previstos: (['A', 'B', 'C'] as const).map(
    (matriz) => entero(programa, [sitio]).mesas[0]?.viajes.traidos[MATRICES.indexOf(matriz)],
  ),
}));

describe('los viajes de las teselas frente a cachegrind', () => {
  it('lo contado es del programa y de los casos que hay ahora en el repositorio', () => {
    expect(huella(new URL('./viajes.c', import.meta.url))).toBe(medido.huella);
    expect(huellaDeLosCasos(CASOS)).toBe(medido.huellaDeLosCasos);
    expect(medido.traidos).toHaveLength(CASOS.length);
  });

  it.each(comparados)('$quien: la mesa trae los mismos que cachegrind', ({ contados, previstos }) => {
    expect(previstos).toEqual(contados);
  });

  it('ninguno baja del mínimo', () => {
    for (const { lado, sitio, contados } of comparados) {
      expect(cuantos(contados)).toBeGreaterThanOrEqual(minimoDeTraidos(lado, sitio));
    }
  });
});
