/** Las obras que citan las mesas del laboratorio 1 existen en el catálogo de la biblioteca. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { registro } from '#ui/laboratorio/registro.ts';

const obras = new Set(
  readFileSync(join(import.meta.dirname, '../../datos/instantanea/obras.jsonl'), 'utf8')
    .split('\n')
    .flatMap((linea) => /^\{"id":"([^"]+)"/u.exec(linea)?.[1] ?? []),
);

describe('las fuentes del laboratorio 1', () => {
  it.each(
    [...(registro.laboratorios.get('lab01')?.mesas.values() ?? [])].map(
      ({ ficha }) => [ficha.id, ficha] as const,
    ),
  )('las de %s están en el catálogo', (_, { fuentes }) => {
    expect(obras.size).toBeGreaterThan(400);
    expect(fuentes.filter(({ recurso }) => !obras.has(recurso))).toEqual([]);
  });
});
