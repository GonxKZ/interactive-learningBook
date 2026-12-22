import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { conGuionesBlandos, cortesDe, GUION_BLANDO, sinGuionesBlandos } from './silabas.ts';

const letra = fc.constantFrom(...'aeiouáéíóúübcdfghjklmnñpqrstvxyz');
const palabras = fc.string({ unit: letra, minLength: 1, maxLength: 18 });

test.prop([fc.string({ unit: 'grapheme' }).map((texto) => texto.replaceAll(GUION_BLANDO, ''))])(
  'quitar las marcas devuelve el texto como estaba',
  (texto) => {
    expect(sinGuionesBlandos(conGuionesBlandos(texto))).toBe(texto);
  },
);

test.prop([palabras])('los cortes van en orden y ningún trozo se queda sin vocal', (palabra) => {
  const cortes = cortesDe(palabra);
  expect(cortes).toEqual([...new Set(cortes)].toSorted((a, b) => a - b));
  const bordes = [0, ...cortes, palabra.length];
  if (cortes.length === 0) return;
  for (let i = 1; i < bordes.length; i += 1)
    expect(palabra.slice(bordes[i - 1], bordes[i])).toMatch(/[aeiouáéíóúüy]/u);
});

test.prop([palabras])('detrás de un corte siempre hay una consonante, y como poco tres letras', (palabra) => {
  for (const corte of cortesDe(palabra)) {
    expect(palabra[corte]).toMatch(/[^aeiouáéíóúü]/u);
    expect(corte).toBeGreaterThanOrEqual(2);
    expect(palabra.length - corte).toBeGreaterThanOrEqual(3);
  }
});
