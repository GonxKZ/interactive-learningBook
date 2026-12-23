import { describe, expect, it } from 'vitest';
import { BIBLIOTECA, tablero } from '../../circuitos/biblioteca.ts';
import { aplanar } from '../../circuitos/red.ts';
import { cajonDe, redDe } from './circuito.ts';

const conUnNo = tablero('a → s', { u1: ['no', 1, 0] }, ['a u1/a', 'u1/s s']);
/** Una caja del lector que se llama igual en dos mesas y no lleva lo mismo dentro. */
const cajaMia = (clase: 'no' | 'y') => ({
  id: 'mia',
  nombre: 'La mía',
  tablero: tablero(
    'a → s',
    { u1: [clase, 1, 0] },
    clase === 'no' ? ['a u1/a', 'u1/s s'] : ['a u1/a u1/b', 'u1/s s'],
  ),
});
const conLaMia = tablero('a → s', { u1: ['mia', 1, 0] }, ['a u1/a', 'u1/s s']);

describe('redDe', () => {
  it('da la misma red que abrir el tablero caja a caja', () => {
    expect(redDe({ tablero: conUnNo, cajas: [] })).toEqual(aplanar(conUnNo, BIBLIOTECA));
  });

  it('un tablero copiado, como llega el de un estado que cruza de hilo, no se vuelve a abrir', () => {
    const primera = redDe({ tablero: conUnNo, cajas: [] });
    expect(redDe({ tablero: structuredClone(conUnNo), cajas: [] })).toBe(primera);
  });

  it('si el lector cambia lo que lleva una caja, la red es otra', () => {
    const [una, otra] = [[cajaMia('no')], [cajaMia('y')]];
    for (const cajas of [una, otra, una])
      expect(redDe({ tablero: conLaMia, cajas })).toEqual(aplanar(conLaMia, cajonDe(cajas)));
  });

  it('al volver a un tablero que ya se había abierto, sigue valiendo su red', () => {
    const nada: readonly [] = [];
    const primera = redDe({ tablero: conUnNo, cajas: nada });
    redDe({ tablero: conLaMia, cajas: [cajaMia('y')] });
    expect(redDe({ tablero: conUnNo, cajas: nada })).toBe(primera);
  });
});
