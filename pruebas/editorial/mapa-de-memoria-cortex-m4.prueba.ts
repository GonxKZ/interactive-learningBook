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

  it.each([
    [0x08000100, 'flash'],
    [0x20000000, 'memoria'],
    [0x20080000, 'bits'],
    [0x22000000, 'alias-sram'],
    [0x43ffffff, 'alias-perifericos'],
    [0x50000000, 'hojas-perifericos'],
    [0xe000ed08, 'vtor'],
    [0xe0050000, 'bus-privado'],
    [0xe0100000, 'hoja-compartida'],
    [0xffffffff, 'hojas-fabricante'],
  ])('al despiezar, la luz de 0x%x se va con %s', (direccion, id) => {
    const montados = montaje({ direccion }).solidos;
    const [luz, suyo] = ['acceso', id].map((cual) => montados.find((solido) => solido.id === cual));
    expect(luz?.aparte).toEqual(suyo?.aparte);
    expect(luz?.turno).toBe(suyo?.turno);
  });

  it('al despiezar, la luz de la palabra del bit se va con el puerto y no con el alias', () => {
    const luz = montaje({ direccion: 0x42400294 }).solidos.find(({ id }) => id === 'bit-del-alias');
    expect(luz?.aparte).toEqual(solidos.find(({ id }) => id === 'puerto-a')?.aparte);
  });
});
