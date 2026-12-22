import { gunzipSync, gzipSync } from 'node:zlib';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { LIBRO } from '#aplicacion/busqueda/_pruebas/libro-pequeno.ts';
import { escribirIndice } from '#aplicacion/busqueda/formato.ts';
import { abrirArchivo, juntarArchivo } from './archivo.ts';
import { publicarIndice } from './publicar.ts';

const HUELLA = '0123456789abcdef';

describe('el archivo de una parte del índice', () => {
  test.prop([fc.string({ unit: 'grapheme' }), fc.uint8Array()])(
    'devuelve el texto y los números que se guardaron',
    (texto, numeros) => {
      expect(abrirArchivo(juntarArchivo(HUELLA, { texto, numeros }))).toEqual({
        huella: HUELLA,
        parte: { texto, numeros },
      });
    },
  );

  it('dice que está cortado si falta la cabecera o un trozo del texto', () => {
    const archivo = juntarArchivo(HUELLA, { texto: 'señal', numeros: new Uint8Array() });
    expect(() => abrirArchivo(archivo.subarray(0, 10))).toThrow('cortado');
    expect(() => abrirArchivo(archivo.subarray(0, -1))).toThrow('cortado');
  });

  it('la huella tiene que ocupar siempre lo mismo', () => {
    expect(() => juntarArchivo('corta', { texto: '', numeros: new Uint8Array() })).toThrow(RangeError);
  });
});

describe('publicar el índice', () => {
  const archivos = publicarIndice(LIBRO);

  it('sale un archivo comprimido por parte, todos con la misma huella', () => {
    expect(archivos.map(({ nombre }) => nombre)).toEqual(['nombres-1.bin', 'nombres-2.bin', 'nombres-3.bin']);
    const abiertos = archivos.map(({ bytes }) => abrirArchivo(gunzipSync(bytes)));
    expect(abiertos.map(({ parte }) => parte.texto)).toEqual(escribirIndice(LIBRO).map(({ texto }) => texto));
    expect(new Set(abiertos.map(({ huella }) => huella)).size).toBe(1);
  });

  it('el mismo libro da los mismos bytes, y otro libro otra huella', () => {
    expect(publicarIndice(LIBRO)).toEqual(archivos);
    const huellaDe = ([primero]: typeof archivos): string =>
      primero === undefined ? '' : abrirArchivo(gunzipSync(primero.bytes)).huella;
    expect(huellaDe(publicarIndice(LIBRO.slice(0, -1)))).not.toBe(huellaDe(archivos));
  });

  it('comprime de verdad', () => {
    const [primero] = archivos;
    const entero = primero === undefined ? new Uint8Array() : gunzipSync(primero.bytes);
    expect(primero?.bytes.length).toBeLessThanOrEqual(gzipSync(entero, { level: 1 }).length);
  });
});
