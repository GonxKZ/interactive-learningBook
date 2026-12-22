/**
 * `<Bytes>` enseña lo mismo que da el procesador. `valores.c` se ejecutó en una máquina real y guardó la
 * huella de miles de líneas por tipo; aquí se calculan las mismas líneas y tienen que dar la misma huella.
 * Si no coincide, `node pruebas/editorial/procesador/comparar.ts` dice cuál es la primera distinta.
 */
import { describe, expect, test } from 'vitest';
import { esTipoDeBytes, TIPOS_DE_BYTES } from '#dominio/explicaciones/bytes/formatos.ts';
import { huella, lineas } from './casos.ts';
import resultados from './resultados.json' with { type: 'json' };

describe('lo que da el procesador', () => {
  test('hay miles de casos de cada tipo', () => {
    expect(Object.keys(resultados.huellas)).toEqual(TIPOS_DE_BYTES);
    expect(resultados.casos).toBeGreaterThanOrEqual(2000);
  });

  test.each(Object.entries(resultados.huellas))('%s', (tipo, esperada) => {
    if (!esTipoDeBytes(tipo)) throw new Error(tipo);
    expect(huella(lineas(tipo, resultados.casos))).toBe(esperada);
  });
});
