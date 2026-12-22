/** La disección desmonta la línea que se ha compilado en `uno.c`, y no una versión parecida. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import asignacion from '#contenido/disecciones/dis-asignacion-en-c.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

describe('dis-asignacion-en-c', () => {
  it('su texto está tal cual en el programa', () => {
    const programa = readFileSync('ejemplos/objetos-y-valores/sumar-uno/uno.c', 'utf8');
    expect(programa).toContain(asignacion.texto.trim());
  });

  it('explica cada pieza y la une a otras', () => {
    expect(defectosDeAnatomia(asignacion)).toEqual([]);
  });

  it('cada pieza señala un trozo del texto', () => {
    expect(Object.keys(asignacion.tramos).sort()).toEqual(asignacion.piezas.map(({ id }) => id).sort());
    const trozo = (id: string): string | undefined => {
      const [tramo] = asignacion.tramos[id] ?? [];
      return tramo && asignacion.texto.slice(tramo.columna - 1, tramo.columnaFinal - 1);
    };
    expect(
      ['destino', 'igual', 'suma', 'suma/contenido', 'suma/mas', 'suma/uno', 'punto-y-coma'].map(trozo),
    ).toEqual(['x', '=', 'x + 1', 'x', '+', '1', ';']);
  });
});
