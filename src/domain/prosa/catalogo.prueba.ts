import { describe, expect, it } from 'vitest';
import { documento } from './_pruebas/documentos.ts';
import { DESCRIPCIONES, REGLAS } from './catalogo.ts';
import { revisar } from './revisar.ts';

describe('catálogo de reglas', () => {
  it('cada regla tiene un identificador propio que se puede escribir en una excepción', () => {
    const identificadores = DESCRIPCIONES.map((descripcion) => descripcion.id);
    expect(DESCRIPCIONES.length).toBeGreaterThan(REGLAS.length);
    for (const regla of REGLAS) expect(identificadores).toContain(regla.id);
    expect(identificadores).toContain('excepcion-sin-motivo');
    expect(identificadores).toContain('excepcion-desconocida');
    expect(identificadores).toContain('excepcion-innecesaria');
    expect(new Set(identificadores).size).toBe(identificadores.length);
    for (const id of identificadores) expect(id).toMatch(/^[a-z]+(?:-[a-z]+)*$/u);
  });

  it('cada regla explica qué detecta, por qué molesta y cómo se arregla', () => {
    for (const { detecta, porQue, arreglo } of DESCRIPCIONES) {
      for (const texto of [detecta, porQue, arreglo]) expect(texto).toMatch(/^\p{Lu}.*[.»]$/u);
    }
  });

  it('la revisión usa todas las reglas si no se le dice otra cosa', () => {
    const hallazgos = revisar(documento('Cabe destacar que, en resumen, la caché no es lenta: es rápida.'));
    expect(hallazgos.map((hallazgo) => hallazgo.regla)).toEqual(['cubrirse', 'resumen', 'no-es-x-es-y']);
    expect(REGLAS.length).toBeGreaterThan(0);
  });
});
