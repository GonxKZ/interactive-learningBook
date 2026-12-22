/**
 * El modelo de la mesa `struct` contra lo que midieron GCC y Clang la última vez que se pasó el
 * contraste (`contraste.json`). Aquí no hace falta ningún compilador: se vuelven a generar los mismos
 * casos con la misma semilla y se comparan con lo guardado.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { generarCasos } from '#dominio/laboratorios/lab04/comun/_pruebas/generador.ts';
import { huellaDelCodigo, huellaDelModelo } from './huella.ts';

const CONTRASTE = z.object({
  semillas: z.tuple([z.number().int()], z.number().int()),
  casos: z.number().int(),
  diferencias: z.record(z.string(), z.number().int()),
  codigo: z.string(),
  medidas: z.array(z.string()),
});

function leerContraste(): z.infer<typeof CONTRASTE> {
  return CONTRASTE.parse(JSON.parse(readFileSync(new URL('contraste.json', import.meta.url), 'utf8')));
}

describe('la mesa struct frente a GCC y Clang', () => {
  const contraste = leerContraste();
  const casos = generarCasos(contraste.semillas[0], contraste.medidas.length);

  it('se contrastó con miles de casos y ninguno salió distinto', () => {
    expect(contraste.casos).toBe(10_000);
    expect(Object.values(contraste.diferencias)).toEqual([0, 0]);
  });

  it('el generador da los mismos casos que entonces', () => {
    expect(huellaDelCodigo(casos)).toBe(contraste.codigo);
  });

  it('el modelo coloca cada miembro donde lo midieron los compiladores', () => {
    const distintos = casos.flatMap((caso, indice) => {
      const modelo = huellaDelModelo(caso);
      return modelo === contraste.medidas[indice]
        ? []
        : [{ indice, modelo, medido: contraste.medidas[indice] }];
    });
    expect(distintos).toEqual([]);
  });
});
