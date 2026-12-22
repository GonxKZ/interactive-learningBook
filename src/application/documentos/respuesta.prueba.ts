import { describe, expect, it } from 'vitest';
import { codificacionAceptada, coincideLaEtiqueta, leerRango } from './respuesta.ts';

describe('el rango de una petición', () => {
  it.each([
    [undefined, { clase: 'entero' }],
    ['bytes=0-99', { clase: 'parte', desde: 0, hasta: 99 }],
    ['bytes=0-0', { clase: 'parte', desde: 0, hasta: 0 }],
    ['bytes=900-', { clase: 'parte', desde: 900, hasta: 999 }],
    ['bytes=900-5000', { clase: 'parte', desde: 900, hasta: 999 }],
    ['bytes=-100', { clase: 'parte', desde: 900, hasta: 999 }],
    ['bytes=-5000', { clase: 'parte', desde: 0, hasta: 999 }],
    ['BYTES = 0-9', { clase: 'parte', desde: 0, hasta: 9 }],
    ['bytes=1000-', { clase: 'imposible' }],
    ['bytes=1000-2000', { clase: 'imposible' }],
    ['bytes=-0', { clase: 'imposible' }],
    // Lo que no se entiende, o pide varios trozos, se contesta con el documento entero.
    ['bytes=99-0', { clase: 'entero' }],
    ['bytes=0-9,20-29', { clase: 'entero' }],
    ['bytes=-', { clase: 'entero' }],
    ['bytes=', { clase: 'entero' }],
    ['bytes=a-b', { clase: 'entero' }],
    ['bytes=0-9x', { clase: 'entero' }],
    ['lineas=0-9', { clase: 'entero' }],
    ['kilobytes=0-9', { clase: 'entero' }],
    ['bytes=99999999999999999999-', { clase: 'imposible' }],
  ])('%s', (cabecera, rango) => {
    expect(leerRango(cabecera, 1000)).toEqual(rango);
  });

  it('de un documento vacío no se puede dar ningún trozo', () => {
    expect(leerRango('bytes=0-', 0)).toEqual({ clase: 'imposible' });
    expect(leerRango('bytes=-1', 0)).toEqual({ clase: 'imposible' });
  });
});

describe('la etiqueta', () => {
  it.each([
    [undefined, false],
    ['"abc"', true],
    ['W/"abc"', true],
    ['"x", "abc"', true],
    ['*', true],
    ['"abcd"', false],
    ['"W/abc"', false],
    ['abc', false],
    ['', false],
  ])('%s', (cabecera, coincide) => {
    expect(coincideLaEtiqueta(cabecera, '"abc"')).toBe(coincide);
  });
});

describe('la compresión que acepta quien pide', () => {
  it.each([
    [undefined, null],
    ['', null],
    ['br', 'br'],
    ['gzip, deflate, br, zstd', 'br'],
    ['gzip', 'gzip'],
    ['GZIP', 'gzip'],
    ['gzip;q=1, br;q=0', 'gzip'],
    ['br;q=0.0, gzip; q=0', null],
    ['*', 'br'],
    ['br;q=0, *', 'gzip'],
    ['*;q=0', null],
    ['identity', null],
    ['brotli', null],
    ['gzip;q=0.5, br;q=0.1', 'br'],
    ['br ; q=0.000, gzip', 'gzip'],
    ['br;q=0.001', 'br'],
    ['br;Q=0', null],
    // Lo que no se entiende no cuenta como permiso.
    ['br;calidad=1', null],
    ['x br', null],
  ])('%s', (cabecera, elegida) => {
    expect(codificacionAceptada(cabecera)).toBe(elegida);
  });
});
