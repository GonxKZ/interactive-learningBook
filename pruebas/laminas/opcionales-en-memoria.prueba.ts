/** Hay tantos dados como bytes dice la ficha, y la chincheta está clavada en el que dice si hay valor. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-opcionales-en-memoria/lamina.ts';
import {
  bytesDe,
  COLUMNAS,
  estadoDelPaso,
  montaje,
  PALABRA,
  REPOSO,
} from '#contenido/laminas/lam-opcionales-en-memoria/montaje.ts';
import type { Caja, Trozo } from '#contenido/laminas/lam-opcionales-en-memoria/montaje.ts';

const CAJAS: readonly Caja[] = COLUMNAS.flatMap(({ cpp, rust }) =>
  rust === undefined ? [cpp] : [cpp, rust],
);
const ficha = (cual: string) => lamina.piezas.find(({ id }) => id === cual);
const suCabida = (cual: string): number | undefined => ficha(cual)?.cabida?.[0]?.cuantos;
const { solidos } = montaje(REPOSO);

/** El trozo en el que cae un byte. */
function trozoDe({ trozos }: Caja, byte: number): Trozo | undefined {
  let desde = 0;
  return trozos.find(({ bytes }) => {
    desde += bytes;
    return byte < desde;
  });
}

describe('en el papel', () => {
  it.each(CAJAS)('$id tiene los bytes que dicen su ficha y su letrero', (caja) => {
    const bytes = bytesDe(caja);
    expect(suCabida(caja.id)).toBe(bytes);
    expect(solidos.find(({ id }) => id === `${caja.id}-bandeja`)?.impresos).toEqual([
      expect.objectContaining({ texto: bytes === 1 ? '1 byte' : `${bytes} bytes` }),
    ]);
    const dados = solidos.filter(({ id }) => id.startsWith(`${caja.id}-trozo-`));
    const cuantos = dados.map(({ copias }) => (copias?.cuantas ?? [1, 1, 1]).reduce((a, b) => a * b, 1));
    expect(cuantos.reduce((a, b) => a + b, 0)).toBe(bytes);
  });

  it('lo que tiene ficha propia ocupa lo que dice su ficha', () => {
    const porPieza = new Map<string, number>();
    for (const { pieza, bytes } of CAJAS.flatMap(({ trozos }) => trozos))
      porPieza.set(pieza, (porPieza.get(pieza) ?? 0) + bytes);
    for (const [pieza, bytes] of porPieza) expect([pieza, bytes]).toEqual([pieza, suCabida(pieza)]);
  });

  it('en C++ la chincheta está siempre en un byte que es solo para ella', () => {
    for (const { cpp } of COLUMNAS)
      expect(trozoDe(cpp, cpp.chincheta.byte)).toMatchObject({ bytes: 1, uso: 'marca' });
  });

  it('en Rust está en el propio valor cuando cabe, y si no, en la palabra de la marca', () => {
    const usos = COLUMNAS.flatMap(({ rust }) =>
      rust === undefined ? [] : [[rust.id, trozoDe(rust, rust.chincheta.byte)?.uso]],
    );
    expect(usos).toEqual([
      ['rust-bool', 'valor'],
      ['rust-f64', 'marca'],
      ['rust-caja', 'valor'],
      ['rust-texto', 'marca'],
    ]);
  });

  it('ningún trozo se parte entre dos palabras', () => {
    for (const { trozos } of CAJAS) {
      let desde = 0;
      for (const { bytes } of trozos) {
        expect((desde % PALABRA) + Math.min(bytes, PALABRA)).toBeLessThanOrEqual(PALABRA);
        desde += bytes;
      }
    }
  });
});

describe('al contarlo', () => {
  it('se enciende la chincheta de la caja de la que se habla, y con ella los bytes que no usa nadie', () => {
    const pasos = lamina.recorridos[0]?.pasos ?? [];
    for (const [paso, { pieza }] of pasos.entries()) {
      const encendidas = montaje(estadoDelPaso('del-bool-al-texto', paso)).solidos.filter(
        ({ luz = 0 }) => luz > 0.35,
      );
      const [caja = '', parte] = pieza.split('/');
      const sinUsar = parte === 'relleno' ? [`${caja}-trozo-2`] : [];
      expect(encendidas.map(({ id }) => id)).toEqual([...sinUsar, `${caja}-cabeza`]);
    }
  });
});
