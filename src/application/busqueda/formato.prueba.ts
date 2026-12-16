import { describe, expect, it } from 'vitest';
import { LIBRO } from './_pruebas/libro-pequeno.ts';
import { codificarNombrados, decodificarNombrados } from './formato.ts';

describe('el índice de nombres de viaje', () => {
  it('se lee igual que se escribió', () => {
    expect(decodificarNombrados(codificarNombrados(LIBRO))).toEqual(LIBRO);
  });

  it('una lista vacía también', () => {
    expect(decodificarNombrados(codificarNombrados([]))).toEqual([]);
  });

  it('no repite la clase de cada elemento: la dice una vez por cada tramo de elementos de la misma clase', () => {
    const terminos = LIBRO.filter(({ elemento }) => elemento.startsWith('termino:'));
    expect(terminos.length).toBeGreaterThan(1);
    expect(codificarNombrados(terminos).split('termino').length - 1).toBe(1);
  });

  it('un índice de otra versión se rechaza con un mensaje que dice qué pasa', () => {
    expect(() => decodificarNombrados('{"version":2,"grupos":[]}')).toThrow(
      'El índice de nombres es de la versión 2 y este buscador lee la 1',
    );
  });

  it.each([
    ['', 'no es JSON'],
    ['[]', 'sin versión'],
    ['{"version":1,"grupos":[["planeta",[["marte","Marte",""]]]]}', 'con una clase que no existe'],
    ['{"version":1,"grupos":[["termino",[["tlb",3,""]]]]}', 'con un título que no es texto'],
    ['{"version":1,"grupos":[["termino",[["tlb","TLB","",[],[],[7]]]]]}', 'que explica algo que no está'],
    [
      '{"version":1,"grupos":[["termino",[["tlb","TLB","",[],[],[0.5]]]]]}',
      'con una referencia que no es un número entero',
    ],
  ])('un índice roto se rechaza: %s (%s)', (texto) => {
    expect(() => decodificarNombrados(texto)).toThrow(/índice de nombres/u);
  });
});
