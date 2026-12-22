import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/lamina.ts';
import {
  BYTES_DE_HOJA,
  donde,
  encendidas,
  estadoDelPaso,
  montaje,
  RECORRIDOS,
  REGIONES,
  REPOSO,
} from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/montaje.ts';
import type { EstadoDelMapa } from '#contenido/laminas/lam-mapa-de-memoria-cortex-m4/montaje.ts';
import { MAPA } from '#dominio/cortex-m/mapa.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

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
    expect(encendidas(REPOSO)).toEqual([]);
    expect(encendidas({ direccion: 'procesador' })).toEqual([]);
    expect(encendidas({ direccion: 0x08000100 })).toEqual([0x08000100]);
    expect(encendidas({ direccion: 0x42400294 })).toEqual([0x42400294, 0x40020014]);
    expect(RECORRIDOS['encender-una-pata'][1]).toBe(0x42400294);
  });
});

type Caja = Extract<Solido, { readonly forma: 'caja' | 'cilindro' | 'esfera' }>;
const esCaja = (solido: Solido | undefined): solido is Caja => solido?.forma === 'caja';
const cajas = (estado: EstadoDelMapa): readonly Caja[] => montaje(estado).solidos.filter(esCaja);
const caja = (id: string): Caja => {
  const suya = cajas(REPOSO).find((una) => una.id === id);
  if (suya === undefined) throw new Error(`No hay ninguna caja «${id}»`);
  return suya;
};
const PASOS: readonly EstadoDelMapa[] = Object.values(RECORRIDOS).flatMap((direcciones) =>
  direcciones.map((direccion) => ({ direccion })),
);

describe('los recorridos', () => {
  it('en cada paso va a la dirección que toca, y uno que no existe es un error', () => {
    for (const { id, pasos } of lamina.recorridos)
      expect([id, [...pasos.keys()].map((paso) => estadoDelPaso(id, paso).direccion)]).toEqual(
        Object.entries(RECORRIDOS).find(([suyo]) => suyo === id),
      );
    expect(() => estadoDelPaso('encender-una-pata', 3)).toThrow('no tiene el paso 3');
    expect(() => estadoDelPaso('otro', 0)).toThrow('de «otro»');
  });
});

describe('el montaje', () => {
  const { solidos } = montaje(REPOSO);

  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('un acceso solo añade: lo demás sigue en su sitio, y ningún nombre se repite', () => {
    const quietos = solidos.filter(({ id }) => id !== 'procesador');
    for (const estado of PASOS) {
      const ahora = montaje(estado).solidos;
      expect(ahora).toEqual(expect.arrayContaining([...quietos]));
      expect(new Set(ahora.map(({ id }) => id)).size).toBe(ahora.length);
    }
  });

  it('sin empezar no hay nada encendido, ni una luz apagada donde nadie ha pedido nada', () => {
    expect(solidos.filter(({ luz = 0, material }) => luz > 0 || material === 'dato')).toEqual([]);
  });

  it('en cada paso se ve algo encendido, también con la pila cerrada', () => {
    for (const estado of PASOS) {
      const todas = cajas(estado);
      const alAire = todas.filter(
        ({ id, luz = 0, en: [, y], mide: [ancho] }) =>
          luz > 0 &&
          (id === 'procesador' ||
            todas.every(
              (otra) =>
                otra.id === id ||
                otra.id === 'procesador' ||
                Math.abs(otra.en[1] - y) > 1 ||
                otra.mide[0] < ancho ||
                (otra.luz ?? 0) > 0,
            )),
      );
      expect([estado.direccion, alAire.length]).toEqual([
        estado.direccion,
        Math.max(1, encendidas(estado).length),
      ]);
    }
  });

  it.each([
    ['flash', 'hojas-codigo'],
    ['memoria', 'hojas-sram'],
    ['bits', 'hojas-sram'],
    ['puerto-a', 'hojas-perifericos'],
  ])('al despiezar, %s sale entera por delante de %s', (id, region) => {
    const [zona, suya] = [caja(id), caja(region)];
    expect(zona.en[2] + (zona.aparte?.[2] ?? 0) - zona.mide[2] / 2).toBeGreaterThan(suya.mide[2] / 2 + 1);
    expect(zona.aparte?.[1]).toBe(suya.aparte?.[1]);
  });

  it.each(['alias-sram', 'alias-perifericos'])('al despiezar, %s sale entera por la izquierda', (id) => {
    const { en, mide, aparte } = caja(id);
    expect(en[0] + (aparte?.[0] ?? 0) + mide[0] / 2).toBeLessThan(-BYTES_DE_HOJA / 2 ** 21 - 1);
  });

  it.each([
    [0x08000100, 'flash', 'hojas-codigo'],
    [0x20000000, 'memoria', 'hojas-sram'],
    [0x20080000, 'bits', 'hojas-sram'],
    [0x22000000, 'alias-sram', 'alias-sram'],
    [0x43ffffff, 'alias-perifericos', 'alias-perifericos'],
    [0x50000000, 'hojas-perifericos', 'hojas-perifericos'],
    [0xe000ed08, 'vtor', 'bus-privado'],
    [0xe0050000, 'bus-privado', 'bus-privado'],
    [0xe0100000, 'hoja-compartida', 'hoja-compartida'],
    [0xffffffff, 'hojas-fabricante', 'hojas-fabricante'],
  ])('al despiezar, la luz de 0x%x se va con %s, y su hoja, con %s', (direccion, bajoLaLuz, suHoja) => {
    const montados = montaje({ direccion }).solidos;
    const comoSube = (id: string) => {
      const { aparte, turno } = montados.find((solido) => solido.id === id) ?? {};
      return [aparte, turno];
    };
    expect(comoSube('acceso-0')).toEqual(comoSube(bajoLaLuz));
    expect(comoSube('hoja-0')).toEqual(comoSube(suHoja));
  });

  it('la luz de la palabra del bit se va con el puerto, y no con el alias', () => {
    const { solidos: montados } = montaje({ direccion: 0x42400294 });
    const luz = montados.find(({ id }) => id === 'acceso-1');
    expect(luz?.aparte).toEqual(caja('puerto-a').aparte);
    expect(montados.find(({ id }) => id === 'hoja-1')?.pieza).toBe('perifericos');
  });
});
