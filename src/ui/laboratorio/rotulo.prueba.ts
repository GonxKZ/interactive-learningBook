import { describe, expect, it } from 'vitest';
import { anchoPara, sitioDelRotulo } from './rotulo.ts';

describe('anchoPara', () => {
  it('en un renglón hace falta sitio para todas las letras', () => {
    // «nada»: 0,61 + 0,58 + 0,61 + 0,58.
    expect(anchoPara('nada', 1)).toBeCloseTo(2.38, 1);
  });

  it('en dos o en tres, para el más ancho de los trozos en los que se parte', () => {
    // «Un búfer», «para todo» y «el banco» van en tres; en dos, «Un búfer para» y «todo el banco».
    const [dos, tres] = [2, 3].map((renglones) => anchoPara('Un búfer para todo el banco', renglones));
    expect(dos).toBeCloseTo(anchoPara('Un búfer para', 1), 1);
    expect(tres).toBeCloseTo(anchoPara('para todo', 1), 1);
  });

  it('una palabra que no cabe en un renglón sigue en el siguiente', () => {
    expect(anchoPara('AddressSanitizer', 2)).toBeCloseTo(anchoPara('AddressSanitizer', 1) / 2, 1);
  });

  it('el código es más estrecho que la prosa, y sus marcas no ocupan', () => {
    expect(anchoPara('`caja`', 1)).toBeCloseTo(4 * 0.45, 1);
  });

  it('en el código, unos puntos suspensivos miden lo que dos letras', () => {
    expect(anchoPara('`new …`', 1)).toBeCloseTo(anchoPara('`new ab`', 1), 5);
  });

  it('por un espacio que no deja partir el renglón no se pasa al siguiente', () => {
    expect(anchoPara('uno 8\u202f192', 2)).toBeGreaterThan(anchoPara('uno 8 192', 2));
  });

  it('sin texto no hace falta sitio', () => {
    expect(anchoPara('', 1)).toBe(0);
  });
});

describe('sitioDelRotulo', () => {
  it('manda el más largo de los dos', () => {
    const [solo] = [sitioDelRotulo(['Con una lista de donde se escribió'])];
    expect(sitioDelRotulo(['Sin ella', 'Con una lista de donde se escribió'])).toEqual(solo);
    expect(sitioDelRotulo(['Con una lista de donde se escribió', 'Sin ella'])).toEqual(solo);
  });
});
