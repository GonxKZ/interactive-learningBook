import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { bordesDe, separarEnTitular, separarNombres, unirCifras } from './uniones.ts';

const trozo = fc.constantFrom(
  '0',
  '24',
  '3,5',
  '65 536',
  ' ',
  '\n',
  'ns',
  'KiB',
  '%',
  'página',
  '§',
  'IV',
  '. A',
  'mov',
  'día',
  'x86-64',
  'alto-bajo',
  '-O2',
  'C++-17',
  '/usr/x86-64',
  '×',
  'n',
);
const textos = fc.oneof(
  fc.string({ unit: 'grapheme' }),
  fc.array(trozo).map((trozos) => trozos.join(' ')),
);
const sinEspacios = (texto: string): string => texto.replace(/\s/gu, '');

test.prop([textos])('solo cambia espacios: lo demás sigue igual y en su sitio', (texto) => {
  expect(sinEspacios(unirCifras(texto))).toBe(sinEspacios(texto));
});

test.prop([textos])('hacerlo dos veces es hacerlo una', (texto) => {
  expect(unirCifras(unirCifras(texto))).toBe(unirCifras(texto));
});

test.prop([textos])('los bordes y el cuerpo, juntos, son el texto', (texto) => {
  const { cierre, cuerpo, apertura } = bordesDe(texto);
  expect(cierre + cuerpo + apertura).toBe(texto);
});

test.prop([textos])('los trozos, juntos, son el texto tal cual', (texto) => {
  for (const separar of [separarNombres, separarEnTitular])
    expect(
      separar(texto)
        .map((trozo) => trozo.texto)
        .join(''),
    ).toBe(texto);
});

const conSignos = fc
  .array(
    fc.constantFrom('x86', '64', 'UTF', 'V', 'árbol', '-', '--', '+', '.', '/', ' ', '\n', '(', '@', '_'),
    {
      maxLength: 30,
    },
  )
  .map((partes) => partes.join(''));

test.prop([conSignos])('un nombre entero lleva guion, no lleva espacios y cabe en un teléfono', (texto) => {
  for (const trozo of separarNombres(texto)) {
    expect(trozo.texto).not.toBe('');
    if (!trozo.junto) continue;
    expect(trozo.texto).toMatch(/^(?=.*-)\S{2,24}$/u);
    expect(separarNombres(trozo.texto)).toEqual([trozo]);
  }
});
