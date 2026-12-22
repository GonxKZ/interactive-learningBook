import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { separarNombres } from './nombres.ts';

const trozos = fc.constantFrom(
  'x86',
  '64',
  'UTF',
  'V',
  'árbol',
  '-',
  '--',
  '+',
  '.',
  '/',
  ' ',
  '\n',
  '(',
  '@',
  '_',
);
const textos = fc.array(trozos, { maxLength: 30 }).map((partes) => partes.join(''));

describe('separar los nombres con guion', () => {
  test.prop([textos])('no cambia ni una letra', (texto) => {
    expect(
      separarNombres(texto)
        .map((trozo) => trozo.texto)
        .join(''),
    ).toBe(texto);
  });

  test.prop([textos])(
    'lo que no se parte lleva guion, no lleva espacios y cabe en una columna estrecha',
    (texto) => {
      for (const { texto: nombre, deUnaPieza } of separarNombres(texto)) {
        expect(nombre).not.toBe('');
        if (deUnaPieza) expect(nombre).toMatch(/^(?=.*-)\S{2,24}$/u);
      }
    },
  );

  test.prop([textos])('lo que ya se ha separado no vuelve a separarse', (texto) => {
    for (const trozo of separarNombres(texto))
      if (trozo.deUnaPieza) expect(separarNombres(trozo.texto)).toEqual([trozo]);
  });
});
