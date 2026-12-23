import { describe, expect, it } from 'vitest';
import { escribirCaso, inventarCaso, responder } from './avisos.ts';

describe('los casos al azar', () => {
  it('son siempre los mismos para la misma semilla y tienen las órdenes que se piden', () => {
    expect(inventarCaso(7, 40)).toEqual(inventarCaso(7, 40));
    expect(inventarCaso(7, 40).ordenes).toHaveLength(40);
  });

  it('pasan por los tres modos', () => {
    expect([0, 1, 2].map((semilla) => inventarCaso(semilla, 5).modo)).toEqual([
      'nivel',
      'flanco',
      'terminada',
    ]);
  });

  it('se escriben como los lee el programa en C, y se contesta una vez por cada pregunta', () => {
    const caso = {
      modo: 'flanco',
      conexiones: 4,
      bufer: 512,
      ordenes: [
        { tipo: 'llega', conexion: 3, bytes: 700 },
        { tipo: 'recoge', maximo: 8 },
        { tipo: 'lee', conexion: 3, bytes: 512 },
        { tipo: 'recoge', maximo: 8 },
        { tipo: 'cuelga', conexion: 1 },
        { tipo: 'recoge', maximo: 8 },
        { tipo: 'lee', conexion: 0, bytes: 1 },
      ],
    } as const;
    expect(escribirCaso(caso)).toBe('flanco:4:512 L3:700 E8 R3:512 E8 F1 E8 R0:1');
    expect(responder(caso)).toBe('[3] 512 [] [1] -');
  });
});
