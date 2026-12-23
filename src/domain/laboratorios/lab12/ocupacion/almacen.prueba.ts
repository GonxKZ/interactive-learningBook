import { describe, expect, it } from 'vitest';
import { ADA, registrosDelWarp, repartir } from './almacen.ts';
import type { Pedido } from './almacen.ts';

const con = (cambios: Partial<Pedido>) =>
  repartir({ registros: 40, hilosPorBloque: 128, compartida: 0, ...cambios }, ADA);

describe('lo que se lleva un warp', () => {
  it('va de ocho en ocho registros por hilo', () => {
    expect([1, 8, 9, 40, 41, 48].map(registrosDelWarp)).toEqual([256, 256, 512, 1280, 1536, 1536]);
  });
});

describe('cuántos bloques caben', () => {
  it('con pocos registros llegan antes los 48 warps', () => {
    // 16 384 registros por parte entre 1280 de cada warp: doce y sobra.
    expect(con({})).toEqual({
      warpsPorBloque: 4,
      porWarp: 1280,
      warpsPorParte: 12,
      bloques: 12,
      warps: 48,
      topes: ['registros', 'warps'],
    });
    expect(con({ registros: 24 }).topes).toEqual(['warps']);
  });

  it('un registro más por hilo puede echar a ocho warps', () => {
    expect(con({ registros: 41 })).toMatchObject({ warpsPorParte: 10, warps: 40, topes: ['registros'] });
  });

  it('lo que sobra en una parte no se junta con lo de las otras', () => {
    // Todos los registros juntos darían para 21 warps de 3072. En cada parte caben cinco.
    expect(con({ registros: 96 })).toMatchObject({ porWarp: 3072, warpsPorParte: 5, warps: 20 });
  });

  it('un bloque entra entero o no entra', () => {
    expect(con({ registros: 96, hilosPorBloque: 256 })).toMatchObject({ bloques: 2, warps: 16 });
    expect(con({ registros: 255, hilosPorBloque: 512 })).toMatchObject({ bloques: 0, warps: 0 });
  });

  it('con bloques pequeños no caben más de 24', () => {
    expect(con({ hilosPorBloque: 32 })).toMatchObject({ bloques: 24, warps: 24, topes: ['bloques'] });
    expect(con({ hilosPorBloque: 33 })).toMatchObject({ warpsPorBloque: 2, bloques: 24, warps: 48 });
  });

  it('la memoria compartida también se reparte, de 128 en 128 bytes y con lo que se queda CUDA', () => {
    // 102 400 entre 20 480 y 1024 más: cuatro bloques. Sin lo de CUDA habrían sido cinco.
    expect(con({ compartida: 20 * 1024 })).toMatchObject({ bloques: 4, topes: ['compartida'] });
    expect(con({ compartida: 19 * 1024 })).toMatchObject({ bloques: 5 });
    expect(con({ compartida: 19 * 1024 + 1 })).toMatchObject({ bloques: 4 });
  });
});
