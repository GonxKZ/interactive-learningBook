import { describe, expect, it } from 'vitest';
import { documento, parrafo } from './_pruebas/documentos.ts';
import { DESCRIPCIONES, REGLAS, revisarConTodas } from './catalogo.ts';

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

  it('la revisión con todas las reglas encuentra lo de cada familia y reconoce los permisos de cualquiera', () => {
    const hallazgos = revisarConTodas(
      documento('Cabe destacar que, en resumen, la caché no es lenta: es rápida.'),
    );
    expect(hallazgos.map((hallazgo) => hallazgo.regla)).toEqual(['cubrirse', 'resumen', 'no-es-x-es-y']);
    const permiso = 'prosa-permite cubrirse, resumen, no-es-x-es-y: es el ejemplo de lo que no se hace';
    expect(
      revisarConTodas(
        documento(parrafo('Cabe destacar que, en resumen, la caché no es lenta: es rápida.', permiso)),
      ),
    ).toEqual([]);
    expect(
      revisarConTodas(documento(parrafo('Hola.', 'prosa-permite excepcion-innecesaria: porque sí'))),
    ).toEqual([]);
  });

  it('no avisa de los nombres de la ontología', () => {
    const texto = documento('El overhead de la llamada.');
    expect(revisarConTodas(texto).map((hallazgo) => hallazgo.regla)).toEqual(['anglicismo']);
    expect(revisarConTodas(texto, new Set(['overhead']))).toEqual([]);
  });
});
