import { describe, expect, it } from 'vitest';
import { dentroDeTermino, tramosDeTerminos } from './terminos.ts';

describe('términos de la ontología', () => {
  it('encuentra los términos enteros, sin distinguir mayúsculas y con cualquier blanco en medio', () => {
    const texto = 'La Memoria\ncaché y la caché son lo mismo; la cachécita no.';
    const tramos = tramosDeTerminos(texto, new Set(['caché', 'memoria caché']));
    expect(tramos.map(({ inicio, fin }) => texto.slice(inicio, fin))).toEqual(['Memoria\ncaché', 'caché']);
  });

  it('no busca nada sin términos y escapa los signos de los nombres', () => {
    expect(tramosDeTerminos('Todo vale.', new Set())).toEqual([]);
    expect(tramosDeTerminos('Todo vale.', new Set([' '])).length).toBe(0);
    const texto = 'Usa C++ y no C.';
    expect(
      tramosDeTerminos(texto, new Set(['c++'])).map(({ inicio, fin }) => texto.slice(inicio, fin)),
    ).toEqual(['C++']);
  });

  it('dice si un tramo cae dentro de un término', () => {
    const terminos = [{ inicio: 4, fin: 10 }];
    expect(dentroDeTermino({ inicio: 4, fin: 10 }, terminos)).toBe(true);
    expect(dentroDeTermino({ inicio: 5, fin: 7 }, terminos)).toBe(true);
    expect(dentroDeTermino({ inicio: 3, fin: 7 }, terminos)).toBe(false);
    expect(dentroDeTermino({ inicio: 8, fin: 11 }, terminos)).toBe(false);
  });
});
