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
