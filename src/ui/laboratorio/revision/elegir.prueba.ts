import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { elegirRepresentativos } from './elegir.ts';

describe('elegir unos pocos momentos que representen a todos', () => {
  it('coge los de más texto y otros repartidos, sin cambiar el orden', () => {
    const palabras = ['a', 'b', 'larguísima', 'c', 'd', 'larga', 'e', 'f'];
    expect(elegirRepresentativos(palabras, 4, (palabra) => palabra.length)).toEqual([
      'a',
      'larguísima',
      'larga',
      'f',
    ]);
  });

  it('con varias cosas que mirar, coge por turnos el que más pesa en cada una', () => {
    const momentos = Array.from({ length: 40 }, (_, paso) => ({
      paso,
      texto: paso === 11 || paso === 12 ? 9 : 1,
      rareza: paso === 6 ? 5 : 0,
    }));
    const elegidos = elegirRepresentativos(
      momentos,
      4,
      ({ texto }) => texto,
      ({ rareza }) => rareza,
    );
    expect(elegidos.map(({ paso }) => paso)).toEqual([0, 6, 11, 39]);
  });

  test.prop([fc.uniqueArray(fc.nat(500), { minLength: 1 }), fc.integer({ min: 1, max: 30 })])(
    'son los que se piden, o todos si no llegan, y van en su orden',
    (numeros, cuantos) => {
      const elegidos = elegirRepresentativos(numeros, cuantos, (numero) => numero);
      expect(elegidos).toHaveLength(Math.min(cuantos, numeros.length));
      expect(elegidos).toEqual(numeros.filter((numero) => elegidos.includes(numero)));
      if (cuantos > 1) expect(elegidos).toContain(Math.max(...numeros));
    },
  );
});
