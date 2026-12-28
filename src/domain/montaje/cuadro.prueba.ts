import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cuaternion, girar, suma } from './algebra.ts';
import { alDerecho, apoyado, cartel, enElCuadro, plancha, recorte } from './cuadro.ts';
import type { Punto } from './cuadro.ts';
import type { V3 } from './montaje.ts';

const numero = fc.double({ min: -40, max: 40, noNaN: true });
const vector: fc.Arbitrary<V3> = fc.tuple(numero, numero, numero);
const mide = fc.double({ min: 0.1, max: 30, noNaN: true });
const grados = fc.double({ min: 0, max: 90, noNaN: true });

const cerca = (a: V3, b: V3): void => {
  a.forEach((x, i) => {
    expect(x).toBeCloseTo(b[i] ?? NaN, 8);
  });
};

describe('un cuadro', () => {
  it('se apoya donde se le dice: su borde de abajo cae ahí, lo levante lo que lo levante', () => {
    fc.assert(
      fc.property(vector, mide, mide, grados, (en, ancho, alto, cuanto) => {
        cerca(enElCuadro(apoyado(en, { ancho, alto, grados: cuanto }), 0, alto / 2), en);
      }),
    );
  });

  it('tiene cada punto donde lo pone el motor al girar el sólido', () => {
    fc.assert(
      fc.property(vector, numero, numero, mide, grados, (en, derecha, abajo, sale, cuanto) => {
        const girado = girar([derecha, sale, abajo], cuaternion([cuanto, 0, 0]));
        cerca(enElCuadro({ en, grados: cuanto }, derecha, abajo, sale), suma(en, girado));
      }),
    );
  });

  it('tumbado es una caja sobre la mesa', () => {
    const cuadro = apoyado([1, 0, 5], { ancho: 4, alto: 2, grados: 0 });
    expect(cuadro.en).toEqual([1, 0, 4]);
    expect(plancha('a', null, cuadro, 0.3, 'papel')).toMatchObject({ mide: [4, 0.3, 2], giro: [0, 0, 0] });
  });
});

describe('un cartel', () => {
  it('crece con sus renglones y no se mete en la mesa', () => {
    const uno = cartel('a', 'p', [0, 0, 0], { renglones: ['hola'], cuerpo: 1 });
    const dos = cartel('b', 'p', [0, 0, 0], { renglones: ['hola', 'y algo más'], cuerpo: 1 });
    if (uno.forma !== 'caja' || dos.forma !== 'caja') throw new Error('no son cajas');
    expect(dos.mide[0]).toBeGreaterThan(uno.mide[0]);
    expect(dos.mide[2]).toBeGreaterThan(uno.mide[2]);
    expect(dos.impresos?.map(({ texto }) => texto)).toEqual(['hola', 'y algo más']);
    for (const { en, mide: suyas } of [uno, dos])
      expect(enElCuadro({ en, grados: 32 }, 0, suyas[2] / 2)[1]).toBeCloseTo(0, 8);
  });
});

describe('un recorte', () => {
  const punto: fc.Arbitrary<Punto> = fc.tuple(numero, numero);
  const vuelta = (contorno: readonly Punto[]): number =>
    contorno.reduce((suya, [x, y], i) => {
      const [a, b] = contorno[(i + 1) % contorno.length] ?? [x, y];
      return suya + x * b - a * y;
    }, 0);

  it('sale en el sentido de las agujas del reloj, con los mismos puntos', () => {
    fc.assert(
      fc.property(fc.array(punto, { minLength: 3, maxLength: 8 }), (contorno) => {
        const derecho = alDerecho(contorno);
        expect(vuelta(derecho)).toBeGreaterThanOrEqual(0);
        expect(derecho.toSorted()).toEqual(contorno.toSorted());
        expect(alDerecho(derecho)).toEqual(derecho);
      }),
    );
  });

  it('va pegado al cuadro, a la distancia que se le dice y con su mismo giro', () => {
    const cuadro = apoyado([0, 0, 0], { ancho: 4, alto: 3, grados: 60 });
    const pegado = recorte('a', 'p', cuadro, {
      contorno: [
        [0, 0],
        [0, 1],
        [1, 0],
      ],
      material: 'papel',
      sale: 0.2,
      grosor: 0.1,
    });
    expect(pegado).toMatchObject({ forma: 'hoja', giro: [60, 0, 0], grosor: 0.1, pieza: 'p' });
    cerca(pegado.en, enElCuadro(cuadro, 0, 0, 0.2));
  });
});
