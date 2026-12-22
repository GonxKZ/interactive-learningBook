/** Lo que se levanta del papel en «Del sitio al valor» tiene las piezas, los bytes y las ventanas de verdad. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-objeto-valor-y-representacion/lamina.ts';
import {
  ANCHO_DE_CASILLA,
  INICIAL,
  montaje,
  ventanasSobre,
  xDelBit,
} from '#contenido/laminas/lam-objeto-valor-y-representacion/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-objeto-valor-y-representacion/montaje.ts';
import { papelDelBit, TIPOS } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';

const ESTADOS: readonly Estado[] = [
  INICIAL,
  { ...INICIAL, bajada: 1 },
  { ...INICIAL, negativo: false, bajada: 1 },
  { ...INICIAL, relleno: 0 },
];

describe.each(ESTADOS)('el montaje con %j', (estado) => {
  const { solidos } = montaje(estado);

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('levanta todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });
});

describe('las casillas', () => {
  const impreso = (estado: Estado, byte: number): string | undefined => {
    const casilla = montaje(estado).solidos.find(({ id }) => id === `byte-${String(byte)}`);
    if (casilla === undefined || !('impresos' in casilla)) return undefined;
    return casilla.impresos.map(({ texto }: { readonly texto: string }) => texto).join('');
  };

  it('llevan escrito lo que guarda cada byte', () => {
    const escritos = Array.from({ length: 16 }, (_, byte) => impreso(INICIAL, byte)).join(' ');
    expect(escritos).toBe('72 aa aa aa 07 00 00 00 00 00 00 00 00 00 00 80');
    expect(impreso(INICIAL, 16)).toBe('');
  });

  it('cambiar el signo solo cambia la última, y el relleno, las tres suyas', () => {
    expect(impreso({ ...INICIAL, negativo: false }, 15)).toBe('00');
    expect([1, 2, 3].map((byte) => impreso({ ...INICIAL, relleno: 0 }, byte))).toEqual(['00', '00', '00']);
    expect(impreso({ ...INICIAL, relleno: 0 }, 0)).toBe('72');
  });
});

describe('los bits', () => {
  /** Dónde está cada bit de los dos objetos y si tiene luz, según el sitio en que se dibuja. */
  const encendidos = (estado: Estado): ReadonlyMap<string, number> => {
    const vistos = new Map<string, number>();
    for (const { id, en, copias } of montaje(estado).solidos.map((solido) => ({
      copias: undefined,
      ...solido,
    }))) {
      if (!id.startsWith('bits-') || copias === undefined) continue;
      Array.from({ length: copias.cuantas[0] }, (_, copia) => {
        const lugar = Math.round((en[0] + copia * copias.paso[0] - xDelBit(0, 7)) / copias.paso[0]);
        const clave = String(lugar + 24 * (8 / ANCHO_DE_CASILLA));
        expect(vistos.has(clave), clave).toBe(false);
        vistos.set(clave, copias.luces[copia] ?? -1);
      });
    }
    return vistos;
  };

  it('están los 128, cada uno una vez, y solo lucen los que valen 1', () => {
    const vistos = encendidos(INICIAL);
    const bytes = [0x72, 0xaa, 0xaa, 0xaa, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x80];
    const esperados = bytes
      .flatMap((byte) => byte.toString(2).padStart(8, '0').split(''))
      .map((bit) => Number(bit) * 255);
    expect(Array.from({ length: 128 }, (_, lugar) => vistos.get(String(lugar)))).toEqual(esperados);
    expect(vistos.size).toBe(128);
  });
});

describe('las ventanas de cada plantilla', () => {
  it.each(['particula', 'double'] as const)(
    'en %s, se ve cada bit que cuenta y se tapa el relleno',
    (tipo) => {
      const ventanas = ventanasSobre(tipo);
      for (let byte = 0; byte < TIPOS[tipo].mide; byte += 1) {
        for (let bit = 0; bit < 8; bit += 1) {
          const x = xDelBit(byte, bit);
          const encima = ventanas.filter(({ desde, hasta }) => x > desde && x < hasta);
          const papel = papelDelBit(tipo, byte, bit);
          expect(encima.length, `byte ${String(byte)}, bit ${String(bit)}, ${papel}`).toBe(
            papel === 'relleno' ? 0 : 1,
          );
          if (tipo === 'double') expect(encima[0]?.pieza).toBe(papel);
        }
      }
    },
  );

  it('el bit que más pesa de cada byte está a la izquierda', () => {
    expect(xDelBit(0, 7)).toBeLessThan(xDelBit(0, 0));
    expect(xDelBit(1, 7) - xDelBit(0, 7)).toBeCloseTo(ANCHO_DE_CASILLA);
  });

  it('bajan hasta casi tocar los bytes', () => {
    const altura = (bajada: number) =>
      montaje({ ...INICIAL, bajada }).solidos.find(({ id }) => id === 'tipo-de-v')?.en[1] ?? 0;
    expect(altura(0)).toBeGreaterThan(altura(1));
    expect(altura(1)).toBeGreaterThan(1);
  });
});
