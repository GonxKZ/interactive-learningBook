import { describe, expect, it } from 'vitest';
import { cotaDeSumas, maximoErrorRelativo, redondearDecimal, ulpDecimal } from './decimal.ts';
import { deTexto, escribir, racional } from './racional.ts';
import type { Racional } from './racional.ts';

function leer(texto: string): Racional {
  const valor = deTexto(texto);
  if (valor === null) throw new Error(`«${texto}» no es un número`);
  return valor;
}

const guardado = (texto: string, cifras: number): string =>
  escribir(redondearDecimal(leer(texto), cifras), 12);

describe('una máquina que guarda unas pocas cifras decimales', () => {
  it.each([
    ['12,43', '12,4'],
    ['12,785', '12,8'],
    ['22,74', '22,7'],
    ['11,1556', '11,2'],
    ['11,1264', '11,1'],
    ['0,0292', '0,0292'],
    ['1001', '1000'],
    ['0', '0'],
  ])('con tres cifras, %s se guarda como %s', (escrito, esperado) => {
    expect(guardado(escrito, 3)).toBe(esperado);
  });

  it('un empate va al que acaba en cifra par', () => {
    expect(guardado('1,245', 3)).toBe('1,24');
    expect(guardado('1,255', 3)).toBe('1,26');
    expect(guardado('-1,245', 3)).toBe('−1,24');
  });

  it('al subir de 9,99 estrena una cifra delante', () => {
    expect(guardado('9,996', 3)).toBe('10');
    expect(guardado('99,95', 3)).toBe('100');
  });

  it('con un número negativo se redondea la magnitud', () => {
    expect(guardado('-52,264', 3)).toBe('−52,3');
  });
});

describe('las medidas del error en base diez', () => {
  it('la ulp cambia con cada potencia de diez', () => {
    expect(escribir(ulpDecimal(leer('0,1'), 3), 12)).toBe('0,001');
    expect(escribir(ulpDecimal(leer('0,0292'), 3), 12)).toBe('0,0001');
    expect(escribir(ulpDecimal(leer('-640'), 3), 12)).toBe('1');
  });

  it('con tres cifras, un redondeo se equivoca como mucho en un 0,5 %', () => {
    expect(maximoErrorRelativo(3)).toEqual(racional(1n, 200n));
  });

  it('tres sumas con u = 0,005 dan una cota de 0,015 / 0,985', () => {
    expect(cotaDeSumas(3, racional(1n, 200n))).toEqual(racional(15n, 985n));
  });

  it('sin sumas no hay error, y cuando ku llega a 1 no hay cota', () => {
    expect(cotaDeSumas(0, racional(1n, 200n))).toEqual(racional(0n));
    expect(cotaDeSumas(199, racional(1n, 200n))).toEqual(racional(199n));
    expect(cotaDeSumas(200, racional(1n, 200n))).toBeNull();
    expect(cotaDeSumas(500, racional(1n, 200n))).toBeNull();
  });
});
