import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { dondeDifieren, esqueleto, respetaElOriginal } from './invariante.ts';

/** Texto en letras latinas sin adornos: su esqueleto es él mismo. */
const CARACTERES_LLANOS = Array.from('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -.,()');
const textoLlano = fc.string({ unit: fc.constantFrom(...CARACTERES_LLANOS), minLength: 1 });

/** Lo que una corrección puede añadir detrás de un carácter: marcas combinantes o un signo de apertura. */
const MARCAS = [0x0301, 0x0303, 0x0308, 0x0300, 0x030c].map((punto) => String.fromCodePoint(punto));
const adorno = fc.constantFrom(...MARCAS, '¿', '¡', '');

/** Inserta un adorno detrás de cada carácter (los signos de apertura quedan sueltos en medio del texto). */
const adornado = textoLlano.chain((texto) =>
  fc
    .array(adorno, { minLength: texto.length, maxLength: texto.length })
    .map((adornos) => ({ texto, corregido: Array.from(texto, (c, i) => c + (adornos[i] ?? '')).join('') })),
);

describe('invariante de la ortografía', () => {
  test.prop([adornado])(
    'añadir tildes, eñes, diéresis y signos de apertura respeta el original',
    ({ texto, corregido }) => {
      expect(respetaElOriginal(texto, corregido)).toBe(true);
      expect(dondeDifieren(texto, corregido)).toBeNull();
    },
  );

  test.prop([textoLlano, fc.nat(), fc.constantFrom('ñ', 'z', 'q', 'x', 'w', 'k', '_')])(
    'cambiar una letra por otra no lo respeta',
    (texto, posicion, letra) => {
      const i = posicion % texto.length;
      const cambiado = texto.slice(0, i) + letra + texto.slice(i + 1);
      fc.pre(esqueleto(cambiado) !== texto);
      expect(respetaElOriginal(texto, cambiado)).toBe(false);
      expect(dondeDifieren(texto, cambiado)).not.toBeNull();
    },
  );

  test.prop([fc.string({ unit: 'binary' })])(
    'el esqueleto no conserva marcas ni signos de apertura',
    (texto) => {
      expect(esqueleto(texto)).not.toMatch(/[\p{M}¿¡]/u);
    },
  );

  test.prop([fc.string({ unit: 'binary' })])('el esqueleto de un esqueleto es el mismo', (texto) => {
    expect(esqueleto(esqueleto(texto))).toBe(esqueleto(texto));
  });

  test.prop([fc.string({ unit: 'binary' })])('la forma de normalización de entrada no importa', (texto) => {
    expect(esqueleto(texto.normalize('NFD'))).toBe(esqueleto(texto.normalize('NFC')));
  });

  test.prop([fc.string({ unit: 'grapheme' }), fc.string({ unit: 'grapheme' })])(
    'dondeDifieren solo calla cuando el corregido respeta el original, en los dos sentidos',
    (a, b) => {
      expect(dondeDifieren(a, b) === null).toBe(respetaElOriginal(a, b));
      expect(respetaElOriginal(a, b)).toBe(respetaElOriginal(b, a));
    },
  );
});
