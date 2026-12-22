import { describe, expect, it } from 'vitest';
import { crearCache } from '../../lab02/comun/cache.ts';
import { bytesTocados, cacheEnMiniatura, RASTRO_VACIO, seguir } from './rastro.ts';

const cache = cacheEnMiniatura(1024);
const leer = (direccion: number, bytes = 4) => ({ tipo: 'lectura' as const, direccion, bytes });
const escribir = (direccion: number, bytes = 4) => ({ tipo: 'escritura' as const, direccion, bytes });

describe('el rastro que dejan unos accesos en la memoria', () => {
  it('junta los accesos por línea, en el orden en que se tocan por primera vez', () => {
    const { rastro } = seguir(
      RASTRO_VACIO,
      [leer(0x10040), leer(0x10000, 8), escribir(0x10044), leer(0x10040)],
      cache,
      crearCache(cache),
      0,
    );
    expect(rastro.lineas.map(({ linea }) => linea)).toEqual([0x401, 0x400]);
    expect(rastro.lineas[0]).toMatchObject({
      leidos: [0b1111, 0],
      escritos: [0b1111_0000, 0],
      desde: 'memoria',
    });
    expect(rastro.lineas[1]).toMatchObject({ leidos: [0xff, 0], escritos: [0, 0] });
    expect(rastro).toMatchObject({ accesos: 4, fallos: 2 });
  });

  it('apunta los bytes de la segunda mitad de la línea aparte', () => {
    const { rastro } = seguir(RASTRO_VACIO, [escribir(0x1003c)], cache, crearCache(cache), 0);
    expect(rastro.lineas[0]?.escritos).toEqual([0, 0xf000_0000]);
    expect(rastro.lineas.map(bytesTocados)).toEqual([4]);
  });

  it('sigue donde se quedó y recuerda de dónde vino cada línea la primera vez', () => {
    const primera = seguir(RASTRO_VACIO, [leer(0x10000)], cache, crearCache(cache), 0);
    const segunda = seguir(primera.rastro, [leer(0x10000), escribir(0x10008)], cache, primera.cache, 5);
    expect(segunda.rastro).toMatchObject({ accesos: 3, fallos: 1 });
    expect(segunda.rastro.lineas).toEqual([
      { linea: 0x400, leidos: [0b1111, 0], escritos: [0xf00, 0], desde: 'memoria', fallos: 1, visita: 5 },
    ]);
    expect(primera.rastro.lineas[0]?.visita).toBe(0);
  });

  it('una línea que ya no cabe en L1 vuelve de L2', () => {
    // L1 de 1 KiB: 16 líneas en 2 conjuntos. Nueve líneas del mismo conjunto no caben en sus ocho vías.
    const nueve = Array.from({ length: 9 }, (_, i) => leer(0x10000 + i * 128));
    const primera = seguir(RASTRO_VACIO, nueve, cache, crearCache(cache), 0);
    const { rastro } = seguir(RASTRO_VACIO, nueve, cache, primera.cache, 0);
    expect(rastro.fallos).toBe(9);
    expect(rastro.lineas.every(({ desde }) => desde === 'L2')).toBe(true);
  });

  it('sin accesos, no cambia nada', () => {
    const estado = crearCache(cache);
    expect(seguir(RASTRO_VACIO, [], cache, estado, 3)).toEqual({ rastro: RASTRO_VACIO, cache: estado });
  });
});
