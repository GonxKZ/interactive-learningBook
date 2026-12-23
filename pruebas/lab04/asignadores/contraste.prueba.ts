/**
 * El modelo de glibc de la mesa `asignadores` contra lo que hizo el `malloc` de verdad la última vez que
 * se pasó el contraste (`contraste.json`). Aquí no se compila nada: se repiten las mismas historias, con
 * las mismas semillas, y se comparan con lo guardado.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generarHistoria, llamadasDe, predecir } from './historias.ts';

const CONTRASTE = z.object({
  semilla: z.number().int(),
  historias: z.number().int(),
  operaciones: z.number().int(),
  distintas: z.number().int(),
  glibc: z.string(),
  medidas: z.array(z.string()),
  llamadas: z.array(z.string()),
});

describe('la mesa asignadores frente a glibc', () => {
  const contraste = CONTRASTE.parse(
    JSON.parse(readFileSync(new URL('contraste.json', import.meta.url), 'utf8')),
  );

  it('se contrastó con la versión que dice la ficha, y ninguna historia salió distinta', () => {
    expect(contraste.historias).toBeGreaterThanOrEqual(1000);
    expect(contraste.distintas).toBe(0);
    expect(contraste.glibc).toContain('2.43');
  });

  it.each(contraste.medidas.map((medida, indice) => ({ indice, medida })))(
    'historia $indice: cada bloque cae donde cayó, y el montón crece y encoge cuando lo hizo',
    ({ indice, medida }) => {
      const historia = generarHistoria(contraste.semilla + indice, contraste.operaciones);
      expect(predecir(historia).join(' ')).toBe(medida);
      expect(llamadasDe(historia)).toBe(contraste.llamadas[indice]);
    },
  );
});
