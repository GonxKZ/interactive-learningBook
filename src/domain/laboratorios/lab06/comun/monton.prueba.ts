import { describe, expect, it } from 'vitest';

import { pedirSeguidos, trozoDeMalloc } from './monton.ts';

describe('trozoDeMalloc, con el reparto de la glibc en x86-64', () => {
  it('suma la palabra de cabecera y redondea a dieciséis', () => {
    expect(trozoDeMalloc(24)).toBe(32);
    expect(trozoDeMalloc(25)).toBe(48);
    expect(trozoDeMalloc(48)).toBe(64);
  });

  it('nunca da menos de treinta y dos bytes', () => {
    expect(trozoDeMalloc(0)).toBe(32);
    expect(trozoDeMalloc(8)).toBe(32);
    expect(trozoDeMalloc(16)).toBe(32);
  });
});

describe('pedirSeguidos', () => {
  it('pone cada bloque detrás del trozo anterior, con su cabecera justo delante', () => {
    const bloques = pedirSeguidos(0x55555556b020n, [24, 16, 24, 16]);
    expect(bloques.map((bloque) => bloque.direccion)).toEqual([
      0x55555556b020n,
      0x55555556b040n,
      0x55555556b060n,
      0x55555556b080n,
    ]);
    expect(bloques[1]).toMatchObject({ pedido: 16, trozo: 32, cabecera: 0x21n });
  });
});
