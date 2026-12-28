import { describe, expect, it } from 'vitest';
import { mesaDelPuntoFijo } from '#dominio/instrumentos/ins-punto-fijo-16-16/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-punto-fijo-16-16/motor.ts';
import { casillasCaidas, casillasDe, casillasDelMedio, viajes } from './geometria.ts';
import type { Casilla } from './geometria.ts';

const { motor } = mesaDelPuntoFijo;
const POR: Configuracion = { operacion: 'producto', a: '1,5', b: '2,25', ancho: 64 };

function tras(configuracion: Configuracion, pasos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < pasos; i++) estado = motor.reducir(estado, { tipo: 'sigue' }).estado;
  return estado;
}

const bits = (casillas: readonly Casilla[]): string => casillas.map((una) => una.bits).join(' ');
const coma = (casillas: readonly Casilla[]): number => casillas.findIndex((una) => una.coma);

describe('las casillas', () => {
  it('el 1,5 es un uno, la coma y otro uno', () => {
    const casillas = casillasDe('a', 98_304);
    expect(bits(casillas)).toBe('0000 0000 0000 0001 1000 0000 0000 0000');
    expect(coma(casillas)).toBe(3);
  });

  it('al multiplicar la coma se va al final de la fila de arriba, y al correr vuelve', () => {
    const [arriba, abajo] = casillasDelMedio(tras(POR, 1));
    expect([coma(arriba), coma(abajo)]).toEqual([7, -1]);
    expect(bits(arriba)).toBe('0000 0000 0000 0000 0000 0000 0000 0011');
    expect(bits(abajo)).toBe('0110 0000 0000 0000 0000 0000 0000 0000');
    const [otraArriba, otraAbajo] = casillasDelMedio(tras(POR, 2));
    expect([coma(otraArriba), coma(otraAbajo)]).toEqual([-1, 3]);
    expect(bits(otraAbajo)).toBe('0000 0000 0000 0011 0110 0000 0000 0000');
  });

  it('las que se caen son las cuatro de la derecha', () => {
    expect(casillasCaidas(tras(POR, 1))).toEqual([]);
    expect(casillasCaidas(tras(POR, 2)).map(({ id }) => id)).toEqual([
      'medio/3',
      'medio/2',
      'medio/1',
      'medio/0',
    ]);
  });

  it('con 32 bits no hay fila de arriba, y sin cuenta no hay nada', () => {
    expect(casillasDelMedio(tras({ ...POR, ancho: 32 }, 1))[0]).toEqual([]);
    expect(casillasDelMedio(tras(POR, 0))[1].every(({ id }) => id === null)).toBe(true);
  });
});

it('al dividir baja primero el uno y después el otro', () => {
  const que = (pasos: number): readonly string[] => {
    const antes = tras({ ...POR, operacion: 'division' }, pasos);
    const { estado, sucesos } = motor.reducir(antes, { tipo: 'sigue' });
    return viajes({ estado, sucesos }).map((viaje) => viaje.que);
  };
  expect([que(0), que(1), que(2), que(3)]).toEqual([['a'], ['b'], ['32 bits'], []]);
});
