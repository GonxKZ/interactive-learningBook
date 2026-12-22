import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { sinPartirCifras } from './cifras.ts';

const trozos = fc.constantFrom(
  '20',
  '3,4',
  '%',
  'KiB',
  'ns',
  'bytes',
  's',
  'y',
  ' ',
  '\n',
  '\u00A0',
  '.',
  '/',
  'ñ',
);
const textos = fc.array(trozos, { maxLength: 30 }).map((partes) => partes.join(''));

describe('pegar cada número a su unidad', () => {
  test.prop([textos])('solo cambia espacios por otros que no se parten', (texto) => {
    const pegado = sinPartirCifras(texto);
    expect(pegado).toHaveLength(texto.length);
    expect(pegado.replace(/\s/gu, ' ')).toBe(texto.replace(/\s/gu, ' '));
  });

  test.prop([textos])('hacerlo dos veces es hacerlo una', (texto) => {
    const pegado = sinPartirCifras(texto);
    expect(sinPartirCifras(pegado)).toBe(pegado);
  });

  test.prop([textos])('después no queda ninguna línea que pueda acabar en medio', (texto) => {
    expect(sinPartirCifras(texto)).not.toMatch(/\d[ \n](?:%|KiB|ns|s)(?![\p{L}\p{N}])/u);
  });
});
