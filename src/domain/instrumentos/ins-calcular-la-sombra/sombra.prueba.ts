import { describe, expect, it } from 'vitest';
import {
  LIBERADO,
  ZONA_ROJA,
  avisa,
  bloqueDe,
  direccionDe,
  direccionDeSombra,
  distanciaEntreBloques,
  esNegativo,
  esUnError,
  estaAlineado,
  llegaHasta,
  seSale,
  tocaZonaRoja,
  valorDeSombra,
  zonaDelante,
} from './sombra.ts';
import type { Montaje, Vida } from './sombra.ts';

const con = (bytes: number, vida: Vida = 'vivo'): Montaje => ({ bytes, bloques: 2, vida });
const sombraDe = (montaje: Montaje, cuantos: number): string =>
  Array.from({ length: cuantos }, (_, i) =>
    valorDeSombra(montaje, i * 8 - 16)
      .toString(16)
      .padStart(2, '0'),
  ).join(' ');

describe('el reparto', () => {
  it.each([
    [1, 16, 32],
    [13, 16, 32],
    [16, 16, 32],
    [17, 16, 48],
    [48, 16, 64],
    [49, 32, 96],
    [96, 32, 128],
    [97, 64, 176],
    [100, 64, 176],
    [184, 64, 256],
    [200, 64, 320],
  ])(
    'para %i bytes, la zona roja es de %i y el siguiente bloque empieza %i después',
    (bytes, zona, hasta) => {
      expect(zonaDelante(bytes)).toBe(zona);
      expect(distanciaEntreBloques(bytes)).toBe(hasta);
    },
  );

  it('sabe en qué bloque cae cada byte', () => {
    const montaje = con(13);
    expect([-1, 0, 12, 13, 31, 32, 44, 45, 64].map((posicion) => bloqueDe(montaje, posicion))).toEqual([
      null,
      0,
      0,
      null,
      null,
      1,
      1,
      null,
      null,
    ]);
  });
});

describe('la sombra', () => {
  it('es la que enseña sombra.c', () => {
    expect(sombraDe(con(13), 8)).toBe('fa fa 00 05 fa fa 00 05');
    expect(sombraDe(con(13, 'en-cuarentena'), 8)).toBe('fa fa fd fd fa fa 00 05');
    expect(sombraDe(con(13, 'entregado-a-otro'), 4)).toBe('fa fa 00 05');
    expect(sombraDe(con(8), 5)).toBe('fa fa 00 fa fa');
  });

  it('está en la dirección entre ocho más el desplazamiento', () => {
    expect(direccionDeSombra(0x7c1ff67e0010)).toBe(0xf847ecf4002);
    expect(direccionDeSombra(0x7c1ff67e0017)).toBe(0xf847ecf4002);
    expect(direccionDeSombra(0x7c1ff67e0018)).toBe(0xf847ecf4003);
  });

  it('reparte cada tamaño en su región', () => {
    expect(direccionDe(con(13), 12)).toBe(0x7c1ff67e001c);
    expect(direccionDe(con(24), 0)).toBe(0x7c2ff67e0010);
    expect(direccionDe(con(100), 176)).toBe(0x7caff67e00f0);
    expect(direccionDe(con(200), 0)).toBe(0x7d0ff67e0040);
  });

  it('los avisos son números negativos', () => {
    expect([0, 1, 7, ZONA_ROJA, LIBERADO].map(esNegativo)).toEqual([false, false, false, true, true]);
  });
});

describe('la comprobación', () => {
  it('con 0 deja pasar cualquier acceso, y con un negativo ninguno', () => {
    expect(avisa(0, { desde: 6, tamano: 4 })).toBe(false);
    expect(avisa(ZONA_ROJA, { desde: 0, tamano: 1 })).toBe(true);
    expect(avisa(LIBERADO, { desde: 0, tamano: 1 })).toBe(true);
  });

  it('con otro valor cuenta hasta dónde llega dentro del grupo', () => {
    expect(llegaHasta({ desde: 12, tamano: 1 })).toBe(5);
    expect(llegaHasta({ desde: 12, tamano: 4 })).toBe(8);
    expect(llegaHasta({ desde: -2, tamano: 1 })).toBe(7);
    expect(avisa(5, { desde: 12, tamano: 1 })).toBe(false);
    expect(avisa(5, { desde: 13, tamano: 1 })).toBe(true);
    expect(avisa(5, { desde: 8, tamano: 8 })).toBe(true);
  });
});

describe('lo que dice C', () => {
  it('solo valen los bytes del bloque del que salió el puntero, y mientras viva', () => {
    expect(seSale(con(13), { desde: 9, tamano: 4 })).toBe(false);
    expect(seSale(con(13), { desde: 10, tamano: 4 })).toBe(true);
    expect(seSale(con(13), { desde: -1, tamano: 4 })).toBe(true);
    expect(esUnError(con(100), { desde: 176, tamano: 1 })).toBe(true);
    expect(esUnError(con(13), { desde: 0, tamano: 1 })).toBe(false);
    expect(esUnError(con(13, 'en-cuarentena'), { desde: 0, tamano: 1 })).toBe(true);
    expect(esUnError(con(13, 'entregado-a-otro'), { desde: 0, tamano: 1 })).toBe(true);
  });

  it('distingue lo que toca zona roja de lo que cae en otro bloque', () => {
    expect(tocaZonaRoja(con(100), { desde: 100, tamano: 1 })).toBe(true);
    expect(tocaZonaRoja(con(100), { desde: 176, tamano: 1 })).toBe(false);
    expect(tocaZonaRoja(con(8), { desde: 6, tamano: 4 })).toBe(true);
    expect(estaAlineado({ desde: 6, tamano: 4 })).toBe(false);
    expect(estaAlineado({ desde: 8, tamano: 4 })).toBe(true);
  });
});
