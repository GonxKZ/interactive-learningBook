import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { destinosDe, partir } from './relato.ts';

describe('partir', () => {
  it('separa el texto de las piezas, los casos, las citas y las palabras en inglés', () => {
    expect(
      partir('Lo elige el [descodificador](descodificador-de-filas), *row decoder*.{salp §2.1, p. 3}'),
    ).toEqual([
      { clase: 'texto', texto: 'Lo elige el ' },
      { clase: 'pieza', texto: 'descodificador', id: 'descodificador-de-filas' },
      { clase: 'texto', texto: ', ' },
      { clase: 'ingles', texto: 'row decoder' },
      { clase: 'texto', texto: '.' },
      { clase: 'cita', obra: 'salp', lugar: '§2.1, p. 3' },
    ]);
    expect(partir('[se cierra](caso:conflicto-de-fila)')).toEqual([
      { clase: 'caso', texto: 'se cierra', id: 'conflicto-de-fila' },
    ]);
  });

  it('no pierde ni una letra de un texto sin marcas', () => {
    fc.assert(
      fc.property(
        fc.string().filter((texto) => texto !== '' && !/[[\]{}*]/u.test(texto)),
        (texto) => {
          expect(partir(texto)).toEqual([{ clase: 'texto', texto }]);
        },
      ),
    );
  });

  it('una marca a medias es un error de quien escribe, y se dice cuál', () => {
    expect(() => partir('Lo elige el [descodificador]')).toThrow('descodificador');
    expect(() => partir('Una cita {salp}')).toThrow('salp');
  });
});

it('destinosDe reúne a dónde se puede ir desde un relato', () => {
  const relato = { apartados: [{ parrafos: ['Un [chip](chip) y [otro](chip).', '[Un caso](caso:leer).'] }] };
  expect(destinosDe(relato)).toEqual({ piezas: ['chip'], casos: ['leer'] });
});
