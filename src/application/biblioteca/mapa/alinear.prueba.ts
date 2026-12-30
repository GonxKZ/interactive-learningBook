import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { alinear } from './alinear.ts';

describe('colocar textos junto a sus puntos', () => {
  it('si no se estorban, cada uno va donde quiere', () => {
    expect(
      alinear(
        [
          { deseado: 10, alto: 20 },
          { deseado: 50, alto: 20 },
        ],
        5,
        100,
      ),
    ).toEqual([10, 50]);
  });

  it('si se pisan, se reparten el desvío', () => {
    expect(
      alinear(
        [
          { deseado: 40, alto: 20 },
          { deseado: 40, alto: 20 },
        ],
        0,
        100,
      ),
    ).toEqual([30, 50]);
    expect(
      alinear(
        [
          { deseado: 40, alto: 20 },
          { deseado: 40, alto: 20 },
        ],
        4,
        100,
      ),
    ).toEqual([28, 52]);
  });

  it('un grupo que crece arrastra a los que alcanza', () => {
    const bloques = [30, 40, 40, 40].map((deseado) => ({ deseado, alto: 10 }));
    expect(alinear(bloques, 0, 100)).toEqual([22.5, 32.5, 42.5, 52.5]);
  });

  it('no se salen por arriba ni por abajo', () => {
    expect(
      alinear(
        [
          { deseado: -30, alto: 20 },
          { deseado: 95, alto: 20 },
        ],
        0,
        100,
      ),
    ).toEqual([0, 80]);
  });

  it('si no caben, van seguidos desde arriba', () => {
    expect(
      alinear(
        [
          { deseado: 50, alto: 60 },
          { deseado: 60, alto: 60 },
        ],
        10,
        100,
      ),
    ).toEqual([0, 70]);
  });

  it('sin bloques no hay nada que colocar', () => {
    expect(alinear([], 5, 100)).toEqual([]);
  });

  const bloques = fc.array(
    fc.record({ deseado: fc.integer({ min: -50, max: 900 }), alto: fc.integer({ min: 1, max: 120 }) }),
    { minLength: 1, maxLength: 9 },
  );

  test.prop([bloques, fc.integer({ min: 0, max: 20 })])(
    'nunca se pisan y conservan su orden',
    (lista, separacion) => {
      const sitios = alinear(lista, separacion, 800);
      expect(sitios).toHaveLength(lista.length);
      sitios.forEach((sitio, k) => {
        const anterior = sitios[k - 1];
        if (anterior !== undefined) {
          expect(sitio).toBeGreaterThanOrEqual(anterior + (lista[k - 1]?.alto ?? 0) + separacion - 1e-6);
        }
      });
    },
  );

  test.prop([bloques])('caben entre los límites siempre que haya sitio para todos', (lista) => {
    const alto = lista.reduce((suma, bloque) => suma + bloque.alto, 0) + 40;
    alinear(lista, 0, alto).forEach((sitio, k) => {
      expect(sitio).toBeGreaterThanOrEqual(0);
      expect(sitio + (lista[k]?.alto ?? 0)).toBeLessThanOrEqual(alto + 1e-6);
    });
  });

  test.prop([bloques, fc.nat(8), fc.constantFrom(-1, 1)])(
    'ningún reparto permitido se aparta menos: mover un grupo a un lado empeora la suma',
    (lista, corte, sentido) => {
      const alto = 5000;
      const sitios = alinear(lista, 0, alto);
      const coste = (de: readonly number[]): number =>
        de.reduce((suma, sitio, k) => suma + (sitio - (lista[k]?.deseado ?? 0)) ** 2, 0);
      const movidos = sitios.map((sitio, k) =>
        (sentido > 0 ? k >= corte : k <= corte) ? sitio + sentido : sitio,
      );
      const permitido = movidos.every(
        (sitio, k) =>
          sitio >= (k === 0 ? 0 : (movidos[k - 1] ?? 0) + (lista[k - 1]?.alto ?? 0)) && sitio <= alto,
      );
      if (permitido) expect(coste(movidos)).toBeGreaterThanOrEqual(coste(sitios) - 1e-6);
    },
  );
});
