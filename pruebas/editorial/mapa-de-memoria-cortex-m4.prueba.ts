import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/lamina.ts';
import {
  BYTES_DE_HOJA,
  donde,
  encendidas,
  montaje,
  RECORRIDOS,
  REGIONES,
} from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/montaje.ts';
import { MAPA } from '#dominio/cortex-m/mapa.ts';

describe('la escala', () => {
  it('las hojas suman 4 GiB, contando la que comparten el bus privado y el fabricante', () => {
    const hojas = REGIONES.reduce((suma, region) => suma + region.hojas, 1);
    expect(hojas * BYTES_DE_HOJA).toBe(2 ** 32);
  });

  it('cada región empieza en la hoja de su primera dirección', () => {
    for (const { pieza, desde } of REGIONES.filter((region) => region.pieza !== 'fabricante')) {
      expect([pieza, MAPA.find(({ id }) => id === pieza)?.desde]).toEqual([pieza, desde * BYTES_DE_HOJA]);
    }
  });

  it('una dirección cae en su hoja, en su renglón y a su distancia del borde', () => {
    expect(donde(0)).toEqual([-8, 0, -7.5]);
    expect(donde(0x00180000)).toEqual([0, 0, -6.5]);
    expect(donde(0x20000000)[1]).toBeCloseTo(32 * 0.16);
  });
});

describe('el acceso', () => {
  it('enciende su dirección y, si es un alias, la palabra del bit', () => {
    expect(encendidas({ direccion: null })).toEqual([]);
    expect(encendidas({ direccion: 0x08000100 })).toEqual([0x08000100]);
    expect(encendidas({ direccion: 0x42400294 })).toEqual([0x42400294, 0x40020014]);
    expect(RECORRIDOS['encender-una-pata'][1]).toBe(0x42400294);
  });
});

describe('el montaje', () => {
  const { solidos } = montaje({ direccion: null });

  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todos los accesos y no repite nombres', () => {
    const nombres = solidos.map(({ id }) => id);
    expect(new Set(nombres).size).toBe(nombres.length);
    for (const direccion of Object.values(RECORRIDOS).flat())
      expect(montaje({ direccion }).solidos.map(({ id }) => id)).toEqual(nombres);
  });
});
