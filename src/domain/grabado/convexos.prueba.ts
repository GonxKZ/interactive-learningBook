import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { V3 } from '../montaje/montaje.ts';
import { atravesar, lamina, partir } from './convexos.ts';
import type { Convexo } from './convexos.ts';
import { cuerposDe } from './cuerpos.ts';
import { cruz, largo, mas, punto, unidad } from './geometria.ts';

const caja = (en: V3, mide: V3, giro?: V3): Convexo => {
  const [cuerpo] = cuerposDe({ id: 'c', forma: 'caja', material: 'resina', en, mide, ...(giro && { giro }) });
  const [convexo] = cuerpo?.convexos ?? [];
  if (convexo === undefined) throw new Error('No hay caja');
  return convexo;
};

/** El volumen, sumando una pirámide por cara desde un punto de dentro. */
function volumen({ caras }: Convexo): number {
  const puntos = caras.flat();
  const centro = puntos.reduce<V3>((suma, p) => mas(suma, p, 1 / puntos.length), [0, 0, 0]);
  return caras.reduce((total, [o = centro, ...resto]) => {
    let suya: V3 = [0, 0, 0];
    resto.forEach((p, i) => {
      suya = mas(suya, cruz(mas(p, o, -1), mas(resto[i + 1] ?? p, o, -1)), 0.5);
    });
    return total + (largo(suya) * Math.abs(punto(unidad(suya), mas(o, centro, -1)))) / 3;
  }, 0);
}

describe('atravesar', () => {
  const dado = caja([0, 0, 0], [2, 2, 2]);

  it('entra por una cara y sale por la de enfrente', () => {
    expect(atravesar(dado, [-5, 1, 0], [1, 0, 0])).toEqual([4, 6]);
    expect(atravesar(dado, [-5, 1, 0], [2, 0, 0])).toEqual([2, 3]);
    // También hacia atrás: es una recta entera.
    expect(atravesar(dado, [5, 1, 0], [1, 0, 0])).toEqual([-6, -4]);
  });

  it('la que pasa de largo no lo toca, vaya o no a lo largo de una cara', () => {
    expect(atravesar(dado, [-5, 3, 0], [1, 0, 0])).toBeNull();
    expect(atravesar(dado, [-5, 1, 0], [1, 1, 0])).toBeNull();
    expect(atravesar(dado, [-5, 1, 0], [0, 0, 1])).toBeNull();
  });

  it('un papel se atraviesa en un solo punto, y solo por dentro de su borde', () => {
    const papel = lamina(
      [
        [-1, 3, -1],
        [1, 3, -1],
        [1, 3, 1],
        [-1, 3, 1],
      ],
      [0, 1, 0],
    );
    expect(atravesar(papel, [0, 0, 0], [0, 1, 0])).toEqual([3, 3]);
    expect(atravesar(papel, [0, 0, 0], [0.5, 1, 0])).toBeNull();
    expect(atravesar(papel, [0, 9, 0], [0, -2, 0])).toEqual([3, 3]);
  });

  it('da igual hacia dónde giren las esquinas del papel', () => {
    const esquinas: readonly V3[] = [
      [-1, 0, -1],
      [1, 0, -1],
      [0, 0, 2],
    ];
    for (const lista of [esquinas, esquinas.toReversed()]) {
      expect(atravesar(lamina(lista, [0, 1, 0]), [0, 5, 0], [0, -1, 0])).toEqual([5, 5]);
      expect(atravesar(lamina(lista, [0, 1, 0]), [1.5, 5, 0], [0, -1, 0])).toBeNull();
    }
  });
});

describe('partir', () => {
  const numero = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });
  const vector = fc.tuple(numero(-1, 1), numero(-1, 1), numero(-1, 1)).filter((v) => largo(v) > 0.1);

  it('las dos partes suman el todo, cada una está en su lado y se tocan justo en el corte', () => {
    fc.assert(
      fc.property(
        fc.tuple(numero(1, 9), numero(1, 9), numero(1, 9)),
        fc.tuple(numero(-180, 180), numero(-180, 180), numero(-180, 180)),
        vector,
        numero(-0.35, 0.35),
        (mide, giro, hacia, cuanto) => {
          const entera = caja([0, 0, 0], mide, giro);
          const normal = unidad(hacia);
          const alturas = entera.caras.flat().map((p) => punto(normal, p));
          const [abajo, arriba] = [Math.min(...alturas), Math.max(...alturas)];
          const lejos = (abajo + arriba) / 2 + (arriba - abajo) * cuanto;
          const { dentro, fuera } = partir(entera, { normal, lejos }, 1e-6);
          if (dentro === null || fuera === null) throw new Error('El plano la cruza por el medio');
          expect(volumen(dentro) + volumen(fuera)).toBeCloseTo(volumen(entera), 6);
          const de = (parte: Convexo) => parte.caras.flat().map((p) => punto(normal, p) - lejos);
          expect(Math.max(...de(dentro))).toBeCloseTo(0, 9);
          expect(Math.min(...de(fuera))).toBeCloseTo(0, 9);
          // Un rayo que entra en la caja pasa por las dos partes sin dejarse nada, o por una sola.
          const desde: V3 = mas([0, 0, 0], normal, -100);
          const enTodo = atravesar(entera, desde, normal);
          const [a, b] = [atravesar(dentro, desde, normal), atravesar(fuera, desde, normal)];
          if (enTodo === null) return;
          expect(Math.min(a?.[0] ?? Infinity, b?.[0] ?? Infinity)).toBeCloseTo(enTodo[0], 6);
          expect(Math.max(a?.[1] ?? -Infinity, b?.[1] ?? -Infinity)).toBeCloseTo(enTodo[1], 6);
        },
      ),
    );
  });

  it('lo que está a un lado, o solo se apoya en el plano, se queda entero', () => {
    const dado = caja([0, 0, 0], [2, 2, 2]);
    const suelo = (lejos: number) => partir(dado, { normal: [0, 1, 0], lejos }, 1e-3);
    expect(suelo(2)).toEqual({ dentro: dado, fuera: null });
    expect(suelo(2 - 5e-4)).toEqual({ dentro: dado, fuera: null });
    expect(suelo(0)).toEqual({ dentro: null, fuera: dado });
    expect(suelo(-3)).toEqual({ dentro: null, fuera: dado });
    expect(suelo(1).fuera).not.toBeNull();
    expect(partir({ caras: [], planos: [] }, { normal: [0, 1, 0], lejos: 0 }, 1e-3)).toEqual({
      dentro: null,
      fuera: null,
    });
  });

  it('un papel se parte en dos papeles, sin caras nuevas', () => {
    const papel = lamina(
      [
        [-2, 0, -1],
        [2, 0, -1],
        [2, 0, 1],
        [-2, 0, 1],
      ],
      [0, 1, 0],
    );
    const { dentro, fuera } = partir(papel, { normal: [1, 0, 0], lejos: 1 }, 1e-6);
    expect([dentro?.caras.length, fuera?.caras.length]).toEqual([1, 1]);
    const ancho = (parte: Convexo | null) => {
      const xs = parte?.caras.flat().map(([x]) => x) ?? [];
      return [Math.min(...xs), Math.max(...xs)];
    };
    expect([ancho(dentro), ancho(fuera)]).toEqual([
      [-2, 1],
      [1, 2],
    ]);
  });
});
