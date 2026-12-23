import { describe, expect, it } from 'vitest';
import { repartirDibujos } from './dibujos-que-se-miran.ts';

const DIBUJADOS = ['ins-uno', 'ins-dos', 'lab02/cache'] as const;

describe('qué dibujos se miran en Chrome', () => {
  it.each([{}, { DIBUJOS: '' }, { DIBUJOS: 'todos' }])('todos, con %j', (entorno) => {
    expect(repartirDibujos(DIBUJADOS, entorno)).toEqual({
      mirados: DIBUJADOS,
      sinMirar: [],
      resumen: 'dibujos mirados: 3 de 3',
    });
  });

  it('todos, y dice por qué ha hecho falta', () => {
    const entorno = { DIBUJOS: 'todos', DIBUJOS_PORQUE: 'cambia package.json, y no se sabe a cuáles afecta' };
    expect(repartirDibujos(DIBUJADOS, entorno).resumen).toBe(
      'dibujos mirados: 3 de 3, porque cambia package.json, y no se sabe a cuáles afecta',
    );
  });

  it('los que se piden, y dice cuáles, por qué y cuáles no', () => {
    const entorno = {
      DIBUJOS: 'lab02/cache, ins-uno',
      DIBUJOS_PORQUE: 'son los que usan algo de lo que cambia',
    };
    expect(repartirDibujos(DIBUJADOS, entorno)).toEqual({
      mirados: ['ins-uno', 'lab02/cache'],
      sinMirar: ['ins-dos'],
      resumen:
        'dibujos mirados: 2 de 3 (ins-uno y lab02/cache), porque son los que usan algo de lo que cambia',
    });
  });

  it('ninguno, si la CI no encuentra a quién afecta el cambio', () => {
    const entorno = { DIBUJOS: 'ninguno', DIBUJOS_PORQUE: 'nada de lo que cambia llega a un dibujo' };
    expect(repartirDibujos(DIBUJADOS, entorno)).toEqual({
      mirados: [],
      sinMirar: DIBUJADOS,
      resumen: 'dibujos mirados: 0 de 3, porque nada de lo que cambia llega a un dibujo',
    });
  });

  it('si se pide uno que no existe, falla y dice los que hay', () => {
    expect(() => repartirDibujos(DIBUJADOS, { DIBUJOS: 'ins-tres,ins-dos' })).toThrow(
      'DIBUJOS pide ins-tres, que no tiene dibujo. Los que hay: ins-uno, ins-dos, lab02/cache',
    );
  });
});
