import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { barajar, crearAzar, tirarEntero, tirarReal } from './azar.ts';

const semillas = fc.integer({ min: 0, max: 2 ** 32 - 1 });

describe('leyes del azar con semilla', () => {
  test.prop([semillas])('la misma semilla da siempre la misma tirada', (semilla) => {
    expect(tirarReal(crearAzar(semilla))).toEqual(tirarReal(crearAzar(semilla)));
  });

  test.prop([semillas])('todo real cae en [0, 1)', (semilla) => {
    const { valor } = tirarReal(crearAzar(semilla));
    expect(valor).toBeGreaterThanOrEqual(0);
    expect(valor).toBeLessThan(1);
  });

  test.prop([semillas, fc.integer({ min: -1000, max: 1000 }), fc.nat(1000)])(
    'todo entero respeta su intervalo cerrado',
    (semilla, minimo, amplitud) => {
      const { valor } = tirarEntero(crearAzar(semilla), minimo, minimo + amplitud);
      expect(Number.isInteger(valor)).toBe(true);
      expect(valor).toBeGreaterThanOrEqual(minimo);
      expect(valor).toBeLessThanOrEqual(minimo + amplitud);
    },
  );

  test.prop([semillas, fc.array(fc.integer())])(
    'barajar permuta sin perder ni inventar',
    (semilla, lista) => {
      const original = [...lista];
      const { valor } = barajar(crearAzar(semilla), lista);
      expect([...valor].sort((a, b) => a - b)).toEqual([...lista].sort((a, b) => a - b));
      expect(lista).toEqual(original);
    },
  );

  test.prop([semillas])('barajar reparte cada elemento por todas las posiciones', (semilla) => {
    const apariciones = new Set<number>();
    let azar = crearAzar(semilla);
    for (let i = 0; i < 200; i += 1) {
      const tirada = barajar(azar, [0, 1, 2, 3]);
      apariciones.add(tirada.valor.indexOf(0));
      azar = tirada.azar;
    }
    expect(apariciones.size).toBe(4);
  });
});
