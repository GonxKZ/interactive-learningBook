import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-utf-8-byte-a-byte/lamina.ts';
import {
  bytesDe,
  deCaracter,
  estadoDelPaso,
  esValido,
  montaje,
  PASOS,
  reparto,
} from '#contenido/laminas/lam-utf-8-byte-a-byte/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

/** Cualquier carácter de verdad. `grapheme` no vale: daría varios puntos de código juntos. */
const caracter = fc.string({ unit: 'binary', minLength: 1, maxLength: 1 });

describe('el reparto de los bits', () => {
  it('no deja defectos en los datos de la lámina', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('escribe los mismos bytes que el codificador del navegador', () => {
    fc.assert(
      fc.property(caracter, (uno) => {
        expect(bytesDe(deCaracter(uno))).toEqual([...new TextEncoder().encode(uno)]);
      }),
    );
  });

  it('no pone dos bits en el mismo hueco', () => {
    for (const uno of ['A', 'ñ', '€', '😀']) {
      const sitios = reparto(deCaracter(uno)).map(({ byte, casilla }) => `${byte}.${casilla}`);
      expect(new Set(sitios).size).toBe(sitios.length);
    }
  });

  it('dice cuántos ceros ha habido que poner delante', () => {
    const ceros = (uno: string) => reparto(deCaracter(uno)).filter(({ sobra }) => sobra).length;
    expect(['A', 'ñ', '€', '😀'].map(ceros)).toEqual([0, 3, 2, 4]);
  });

  it('escribe la forma larga del punto y la da por mala', () => {
    const largo = { codigo: 0x2e, bytes: 2, repartido: true };
    expect(bytesDe(largo)).toEqual([0xc0, 0xae]);
    expect(esValido(largo)).toBe(false);
    expect(() => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytesDe(largo)))).toThrow();
  });

  it('tampoco admite los números que se reservó UTF-16 ni los que se pasan de U+10FFFF', () => {
    expect(esValido({ codigo: 0xd800, bytes: 3, repartido: false })).toBe(false);
    expect(esValido({ codigo: 0xe000, bytes: 3, repartido: false })).toBe(true);
    expect(esValido({ codigo: 0x11_0000, bytes: 4, repartido: false })).toBe(false);
  });
});

describe('el montaje del reparto', () => {
  const enie = deCaracter('ñ');

  it('tiene al menos un sólido de cada pieza y ninguno de otra', () => {
    const montadas = new Set(montaje(enie).solidos.flatMap(({ pieza }) => pieza ?? []));
    expect([...montadas].toSorted()).toEqual(lamina.piezas.map(({ id }) => id).toSorted());
  });

  it('lleva cada bit a su hueco sin cambiarlo por otro', () => {
    const nombres = (repartido: boolean) => montaje({ ...enie, repartido }).solidos.map(({ id }) => id);
    expect(nombres(true)).toEqual(nombres(false));
    expect(new Set(nombres(true)).size).toBe(nombres(true).length);
  });

  it('tiene un estado por cada paso de sus recorridos, y en todos cambia algo', () => {
    expect(Object.keys(PASOS)).toEqual(lamina.recorridos.map(({ id }) => id));
    for (const { id, pasos } of lamina.recorridos) {
      expect([id, PASOS[id]?.length]).toEqual([id, pasos.length]);
      const dibujos = pasos.map((_, paso) => JSON.stringify(montaje(estadoDelPaso(id, paso))));
      expect(new Set(dibujos).size, id).toBeGreaterThan(1);
    }
    expect(() => estadoDelPaso('una-enie', 10)).toThrow('No hay un paso 11');
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });
});
