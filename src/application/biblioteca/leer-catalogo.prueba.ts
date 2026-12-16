import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { bibliotecaArbitraria } from './_pruebas/arbitrarias.ts';
import { SEIS_OBRAS } from './_pruebas/catalogos.ts';
import { compactar } from './catalogo.ts';
import { leerCatalogo } from './leer-catalogo.ts';

const comoLlega = (valor: unknown): unknown => JSON.parse(JSON.stringify(valor));

describe('leer el catálogo compacto que llega por la red', () => {
  it('acepta el que sale de compactar, tal cual', () => {
    expect(leerCatalogo(comoLlega(SEIS_OBRAS))).toEqual(SEIS_OBRAS);
  });

  test.prop([bibliotecaArbitraria])('acepta cualquier catálogo compactado y lo deja igual', (biblioteca) => {
    const compacto = compactar(biblioteca);
    expect(leerCatalogo(comoLlega(compacto))).toEqual(compacto);
  });

  it('rechaza lo que no tiene la forma, sin fallar', () => {
    const malos: unknown[] = [
      null,
      42,
      'catálogo',
      [],
      {},
      { ...SEIS_OBRAS, anios: { desde: 1936 } },
      { ...SEIS_OBRAS, opciones: { ...SEIS_OBRAS.opciones, tema: [{ clave: 1, etiqueta: 'x' }] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, tipo: [[0, 6]] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, tipo: [[-1]] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, tipo: [[0.5]] } },
      { ...SEIS_OBRAS, miembros: { ...SEIS_OBRAS.miembros, ruta: [[0]] } },
      { ...SEIS_OBRAS, obras: { ...SEIS_OBRAS.obras, titulos: ['solo uno'] } },
      { ...SEIS_OBRAS, obras: { ...SEIS_OBRAS.obras, autores: SEIS_OBRAS.obras.autores.map(() => 'Ada') } },
      { ...SEIS_OBRAS, obras: { ...SEIS_OBRAS.obras, carpetas: [0, 0, 1, 1, 2, 9] } },
      {
        ...SEIS_OBRAS,
        obras: { ...SEIS_OBRAS.obras, aniosOriginales: [1936, 1978, 1991, 2020, 1994, '2007'] },
      },
    ];
    for (const malo of malos) expect(leerCatalogo(comoLlega(malo))).toBeNull();
  });

  test.prop([fc.jsonValue()])('cualquier JSON se lee sin fallar', (valor) => {
    expect(() => leerCatalogo(valor)).not.toThrow();
  });
});
