import { describe, expect, it } from 'vitest';
import { ensamblar } from './ensamblador.ts';
import { registrosNombrados } from './nombrados.ts';

function nombres(fuente: string, iniciales?: Parameters<typeof registrosNombrados>[1]): string {
  const ensamblado = ensamblar(fuente);
  if (!ensamblado.correcto) throw new Error('El programa de la prueba no está bien escrito');
  return registrosNombrados(ensamblado.programa, iniciales)
    .map(({ banco, numero }) => `${banco}${String(numero)}`)
    .join(' ');
}

describe('los registros que nombra un programa', () => {
  it('van primero los enteros, cada banco por número, sin repetir', () => {
    expect(nombres('fadd.s f11, f2, f11\nadd a1, a0, sp\nadd a0, a0, a1\nfmv.w.x f1, t0')).toBe(
      'x2 x5 x10 x11 f1 f2 f11',
    );
  });

  it('`zero` no está nunca, y `f0` sí', () => {
    expect(nombres('add zero, zero, zero\nfadd.s f0, f0, f0')).toBe('f0');
    expect(nombres('nop', [{ banco: 'x', numero: 0 }])).toBe('');
  });

  it('cuentan los que reciben un valor antes de empezar', () => {
    expect(
      nombres('li t0, 1', [
        { banco: 'x', numero: 9 },
        { banco: 'f', numero: 3 },
        { banco: 'x', numero: 5 },
      ]),
    ).toBe('x5 x9 f3');
  });
});
