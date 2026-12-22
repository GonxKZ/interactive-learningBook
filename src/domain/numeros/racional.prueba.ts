import { describe, expect, it } from 'vitest';
import {
  absoluto,
  clave,
  comparar,
  deClave,
  deTexto,
  dividir,
  escribir,
  multiplicar,
  negar,
  parteEntera,
  potenciaDeDos,
  racional,
  restar,
  sumar,
} from './racional.ts';

describe('un racional', () => {
  it('se guarda reducido y con el signo arriba', () => {
    expect(racional(6n, -4n)).toEqual({ n: -3n, d: 2n });
    expect(racional(0n, -7n)).toEqual({ n: 0n, d: 1n });
  });

  it('no admite un denominador cero', () => {
    expect(() => racional(1n, 0n)).toThrow('entre cero');
    expect(() => dividir(racional(1n), racional(0n))).toThrow('entre cero');
  });

  it('hace las cuatro cuentas sin perder nada', () => {
    const decimo = racional(1n, 10n);
    const quinto = racional(1n, 5n);
    expect(sumar(decimo, quinto)).toEqual(racional(3n, 10n));
    expect(restar(decimo, quinto)).toEqual(racional(-1n, 10n));
    expect(multiplicar(decimo, quinto)).toEqual(racional(1n, 50n));
    expect(dividir(decimo, quinto)).toEqual(racional(1n, 2n));
    expect(negar(decimo)).toEqual(racional(-1n, 10n));
    expect(absoluto(racional(-1n, 10n))).toEqual(decimo);
    expect(absoluto(decimo)).toEqual(decimo);
  });

  it('compara por el valor', () => {
    expect(comparar(racional(1n, 3n), racional(1n, 2n))).toBe(-1);
    expect(comparar(racional(1n, 2n), racional(2n, 4n))).toBe(0);
    expect(comparar(racional(-1n, 3n), racional(-1n, 2n))).toBe(1);
  });

  it('la parte entera va hacia abajo también con negativos', () => {
    expect(parteEntera(racional(7n, 2n))).toBe(3n);
    expect(parteEntera(racional(-7n, 2n))).toBe(-4n);
    expect(parteEntera(racional(-4n, 2n))).toBe(-2n);
  });

  it('da las potencias de dos a los dos lados del uno', () => {
    expect(potenciaDeDos(3)).toEqual(racional(8n));
    expect(potenciaDeDos(-3)).toEqual(racional(1n, 8n));
    expect(potenciaDeDos(0)).toEqual(racional(1n));
  });

  it('va y vuelve de un texto plano', () => {
    expect(clave(racional(-13n, 2n))).toBe('-13/2');
    expect(deClave('-13/2')).toEqual(racional(-13n, 2n));
    expect(() => deClave('6,5')).toThrow('6,5');
  });
});

describe('leer un número escrito por una persona', () => {
  it.each([
    ['6,5', racional(13n, 2n)],
    ['6.5', racional(13n, 2n)],
    [' -0,1 ', racional(-1n, 10n)],
    ['−0,1', racional(-1n, 10n)],
    ['+3', racional(3n)],
    [',5', racional(1n, 2n)],
    ['5,', racional(5n)],
    ['1e-3', racional(1n, 1000n)],
    ['2,5E2', racional(250n)],
    ['3/8', racional(3n, 8n)],
    ['16 384', racional(16384n)],
    ['16\u202f384', racional(16384n)],
  ])('lee %j', (texto, valor) => {
    expect(deTexto(texto)).toEqual(valor);
  });

  it.each(['', '-', ',', 'e5', 'uno', '1,2,3', '3/0', '1/2/3', '1e999', '1e-999', '9'.repeat(200)])(
    'no entiende %j',
    (texto) => {
      expect(deTexto(texto)).toBeNull();
    },
  );
});

describe('escribirlo en decimal', () => {
  it.each([
    [racional(13n, 2n), 10, '6,5'],
    [racional(-13n, 2n), 10, '−6,5'],
    [racional(0n), 10, '0'],
    [racional(1n, 3n), 5, '0,33333…'],
    [racional(-2n, 3n), 3, '−0,666…'],
    [racional(16384n), 10, '16\u202f384'],
    [racional(1840n), 10, '1840'],
    [racional(1234567n, 10n), 10, '123\u202f456,7'],
    [racional(1n, 512n), 10, '0,001953125'],
    [racional(1n, 512n), 3, '0,00195…'],
    [racional(1n, 1024n * 1024n * 1024n), 4, '9,313… · 10⁻¹⁰'],
    [racional(3n * 10n ** 70n), 4, '3 · 10⁷⁰'],
    [racional(123456789n), 4, '123\u202f456\u202f789'],
    [racional(1n, 1000000n), 4, '0,000001'],
    [racional(1n, 10000000n), 4, '1 · 10⁻⁷'],
    [racional(10000001n, 10000000n), 4, '1,000…'],
    [racional(10n ** 15n - 1n), 4, '999\u202f999\u202f999\u202f999\u202f999'],
    [racional(10n ** 15n), 4, '1 · 10¹⁵'],
  ])('escribe %o con %i cifras', (valor, cifras, texto) => {
    expect(escribir(valor, cifras)).toBe(texto);
  });
});
