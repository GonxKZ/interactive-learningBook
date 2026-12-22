import { describe, expect, it } from 'vitest';
import { cuantos, enumerar, hexadecimal32, numero, porcentaje } from './texto.ts';

describe('numero', () => {
  it('escribe la coma decimal', () => {
    expect(numero(2.25, 2)).toBe('2,25');
    expect(numero(7, 1)).toBe('7,0');
  });

  it('separa los millares solo a partir de cinco cifras', () => {
    expect(numero(1840)).toBe('1840');
    expect(numero(16_384)).toBe('16\u202f384');
    expect(numero(1_234_567.891, 2)).toBe('1\u202f234\u202f567,89');
  });

  it('usa el signo menos y no escribe un cero negativo', () => {
    expect(numero(-12)).toBe('−12');
    expect(numero(-0.001, 1)).toBe('0,0');
  });
});

describe('porcentaje', () => {
  it('lleva un espacio que no se parte antes del signo', () => {
    expect(porcentaje(1, 5)).toBe('20\u00a0%');
    expect(porcentaje(89, 1000, 1)).toBe('8,9\u00a0%');
  });

  it('no divide por cero', () => {
    expect(porcentaje(0, 0)).toBe('0\u00a0%');
  });
});

describe('cuantos', () => {
  it('concuerda con la cantidad', () => {
    expect(cuantos(1, 'foto')).toBe('1 foto');
    expect(cuantos(0, 'foto')).toBe('0 fotos');
    expect(cuantos(2, 'servidor', 'servidores')).toBe('2 servidores');
  });
});

describe('enumerar', () => {
  it('une con comas y una «y»', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['Cádiz'])).toBe('Cádiz');
    expect(enumerar(['Cádiz', 'Lugo'])).toBe('Cádiz y Lugo');
    expect(enumerar(['Cádiz', 'Lugo', 'Soria'])).toBe('Cádiz, Lugo y Soria');
  });

  it('cambia la «y» por «e» delante del sonido i', () => {
    expect(enumerar(['Soria', 'Irún'])).toBe('Soria e Irún');
    expect(enumerar(['Soria', 'Híjar'])).toBe('Soria e Híjar');
    expect(enumerar(['cobre', 'hierro'])).toBe('cobre y hierro');
  });
});

describe('hexadecimal32', () => {
  it('rellena con ceros y parte en dos grupos', () => {
    expect(hexadecimal32(0x3fa2)).toBe('0x0000 3fa2');
    expect(hexadecimal32(0xffffffff)).toBe('0xffff ffff');
  });
});
