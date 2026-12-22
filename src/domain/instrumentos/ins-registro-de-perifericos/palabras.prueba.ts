import { describe, expect, it } from 'vitest';
import { elByte, enumerar, lasLuces, loQuePasaFuera, losAvisos, losBits, segun } from './palabras.ts';

describe('enumerar', () => {
  it.each<[readonly string[], string]>([
    [[], ''],
    [['uno'], 'uno'],
    [['uno', 'dos'], 'uno y dos'],
    [['uno', 'dos', 'tres', 'cuatro'], 'uno, dos, tres y cuatro'],
  ])('%j', (cosas, frase) => {
    expect(enumerar(cosas)).toBe(frase);
  });
});

describe('los números de bit, en singular y en plural', () => {
  it('dice las luces por su nombre y las que no lo tienen, por su número', () => {
    expect(lasLuces(0b1)).toBe('la luz azul');
    expect(lasLuces(0b1011)).toBe('la luz azul, la luz verde y la luz 3');
  });

  it('dice los bits', () => {
    expect(losBits(0b100)).toBe('el bit 2');
    expect(losBits(0b1010_0001)).toBe('los bits 0, 5 y 7');
  });

  it('dice los avisos', () => {
    expect(losAvisos(0b1)).toBe('el aviso de la pata 0');
    expect(losAvisos(0b110)).toBe('los avisos de las patas 1 y 2');
  });

  it('elige la forma del verbo', () => {
    expect([0b1, 0b1000, 0b11].map((bits) => segun(bits, 'había', 'habían'))).toEqual([
      'había',
      'había',
      'habían',
    ]);
  });
});

describe('elByte', () => {
  it.each([
    [0x41, 'la letra «A»'],
    [0x7a, 'la letra «z»'],
    [0x5b, 'el byte 0x5b'],
    [0x31, 'el byte 0x31'],
    [7, 'el byte 7'],
  ])('%i es %s', (byte, nombre) => {
    expect(elByte(byte)).toBe(nombre);
  });
});

it('cuenta lo que ocurre fuera', () => {
  expect(loQuePasaFuera({ tipo: 'enciende', bits: 0b110 })).toBe(
    'La otra parte del programa enciende la luz verde y la luz 2',
  );
  expect(loQuePasaFuera({ tipo: 'avisa', pata: 5 })).toBe('Cambia la pata 5');
  expect(loQuePasaFuera({ tipo: 'letra', letra: 0x56 })).toBe('Llega la letra «V»');
});
