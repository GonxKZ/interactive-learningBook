import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  aliasDelBit,
  bitDelAlias,
  DIRECCION_MAXIMA,
  enHexadecimal,
  leerDireccion,
  MAPA,
  regionDe,
} from './mapa.ts';

const direccion = fc.integer({ min: 0, max: DIRECCION_MAXIMA });
const conAlias = fc
  .tuple(fc.constantFrom(0x20000000, 0x40000000), fc.integer({ min: 0, max: 0xfffff }))
  .map(([zona, distancia]) => zona + distancia);

describe('el mapa del Cortex-M4', () => {
  test.prop([direccion])('cada dirección está en una región y solo en una', (d) => {
    expect(MAPA.filter(({ desde, hasta }) => desde <= d && d <= hasta)).toEqual([regionDe(d)]);
  });

  test.prop([direccion])('una dirección escrita se vuelve a leer igual', (d) => {
    expect(leerDireccion(enHexadecimal(d))).toBe(d);
    expect(leerDireccion(String(d))).toBe(d);
  });
});

describe('el alias de un bit', () => {
  test.prop([conAlias, fc.integer({ min: 0, max: 7 })])('ida y vuelta', (d, bit) => {
    const alias = aliasDelBit(d, bit);
    expect(alias).not.toBeNull();
    expect(alias === null ? null : bitDelAlias(alias)).toEqual({ direccion: d, bit });
  });

  test.prop([conAlias, conAlias, fc.integer({ min: 0, max: 7 }), fc.integer({ min: 0, max: 7 })])(
    'dos bits distintos tienen alias distintos, y en palabras separadas',
    (una, otra, bit, otroBit) => {
      fc.pre(una !== otra || bit !== otroBit);
      const distancia = Math.abs((aliasDelBit(una, bit) ?? 0) - (aliasDelBit(otra, otroBit) ?? 0));
      expect(distancia).toBeGreaterThanOrEqual(4);
      expect(distancia % 4).toBe(0);
    },
  );
});
