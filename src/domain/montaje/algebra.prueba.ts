import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  cruz,
  ejesHacia,
  largo,
  limitar,
  luz,
  mezcla,
  mezclaV,
  perspectiva,
  por,
  producto,
  punto,
  repartida,
  resta,
  suave,
  suma,
  unidad,
  vista,
} from './algebra.ts';
import { camaraDe, CLARIDAD, ejesDe, proyectar } from './camara.ts';
import type { Pose, V3 } from './montaje.ts';

const cerca = (a: readonly number[], b: readonly number[], cifras = 10): void => {
  expect(a).toHaveLength(b.length);
  a.forEach((x, i) => {
    expect(x).toBeCloseTo(b[i] ?? NaN, cifras);
  });
};

/** Lo que hace la tarjeta gráfica con un punto: la matriz, por columnas, y después dividir por w. */
function aplicar(m: Float32Array, [x, y, z]: V3): { x: number; y: number; z: number; w: number } {
  const fila = (k: number): number =>
    (m[k] ?? NaN) * x + (m[4 + k] ?? NaN) * y + (m[8 + k] ?? NaN) * z + (m[12 + k] ?? NaN);
  const w = fila(3);
  return { x: fila(0) / w, y: fila(1) / w, z: fila(2) / w, w };
}

const numero = fc.double({ min: -50, max: 50, noNaN: true });
const vector = fc.tuple(numero, numero, numero);

describe('mezclar y limitar', () => {
  it('a un cuarto del camino se está a un cuarto del camino', () => {
    expect(mezcla(10, 30, 0.25)).toBe(15);
    expect(mezclaV([10, 0, -4], [30, 8, 4], 0.25)).toEqual([15, 2, -2]);
  });

  it('limitar deja lo que cabe y corta lo que sobra por cada lado', () => {
    expect([limitar(-3), limitar(0.4), limitar(7)]).toEqual([0, 0.4, 1]);
    expect([limitar(1, 2, 5), limitar(3, 2, 5), limitar(9, 2, 5)]).toEqual([2, 3, 5]);
  });

  it('suave arranca y frena sin tirones y pasa por la mitad a mitad de camino', () => {
    expect([suave(2, 6, 1), suave(2, 6, 2), suave(2, 6, 4), suave(2, 6, 6), suave(2, 6, 9)]).toEqual([
      0, 0, 0.5, 1, 1,
    ]);
    expect(suave(2, 6, 3)).toBeCloseTo(0.15625, 12);
    // En los extremos casi no se mueve; en el centro va una vez y media más deprisa que en línea recta.
    expect(suave(0, 1, 0.01)).toBeLessThan(0.001);
    expect((suave(0, 1, 0.501) - suave(0, 1, 0.499)) / 0.002).toBeCloseTo(1.5, 4);
  });
});

describe('los ejes de quien mira', () => {
  it('son perpendiculares, miden uno y guardan la mano derecha', () => {
    fc.assert(
      fc.property(vector, (hacia) => {
        fc.pre(largo(hacia) > 1e-3);
        const { derecha, arriba, adelante } = ejesHacia(hacia);
        for (const eje of [derecha, arriba, adelante]) expect(largo(eje)).toBeCloseTo(1, 9);
        expect(punto(derecha, arriba)).toBeCloseTo(0, 9);
        expect(punto(derecha, adelante)).toBeCloseTo(0, 9);
        cerca(cruz(derecha, arriba), por(adelante, -1), 9);
        cerca(adelante, unidad(hacia), 9);
      }),
    );
  });

  it('mirando de lado, arriba es arriba; mirando en picado, la vertical pasa a ser el fondo', () => {
    cerca(ejesHacia([0, 0, -5]).arriba, [0, 1, 0]);
    cerca(ejesHacia([0, 0, -5]).derecha, [1, 0, 0]);
    expect(ejesHacia([3, -2, 1]).arriba[1]).toBeGreaterThan(0);
    cerca(ejesHacia([0, -1, 0]).arriba, [0, 0, -1]);
    cerca(ejesHacia([0, -1, 0]).derecha, [1, 0, 0]);
  });
});

describe('las matrices de la tarjeta gráfica', () => {
  const pose: Pose = { mira: [3, 1, -2], distancia: 10, grados: 30, altura: 40 };
  const camara = camaraDe(pose, { ancho: 400, alto: 300 });

  it('ponen cada punto donde lo pone la cuenta con la que se graba la estampa', () => {
    const todo = producto(perspectiva(camara.semi, 1, 100), vista(camara.ejes));
    fc.assert(
      fc.property(vector, (desvio) => {
        const donde = suma(pose.mira, por(desvio, 0.05));
        const { x, y, fondo } = proyectar(camara, donde);
        // El ojo está en el origen: a la tarjeta le llega cada punto restado del ojo.
        const enPantalla = aplicar(todo, resta(donde, camara.ojo));
        expect(enPantalla.x).toBeCloseTo(x * 2 - 1, 4);
        expect(enPantalla.y).toBeCloseTo(1 - y * 2, 4);
        expect(enPantalla.w).toBeCloseTo(fondo, 4);
      }),
    );
  });

  it('la profundidad va de -1 en el plano de cerca a 1 en el de lejos, y lo que está más lejos queda detrás', () => {
    const p = perspectiva([0.5, 0.25], 2, 50);
    expect(aplicar(p, [0, 0, -2]).z).toBeCloseTo(-1, 5);
    expect(aplicar(p, [0, 0, -50]).z).toBeCloseTo(1, 5);
    expect(aplicar(p, [0, 0, -10]).z).toBeLessThan(aplicar(p, [0, 0, -11]).z);
  });

  it('lo que está en el borde del campo cae en el borde de la pantalla', () => {
    const { x, y } = aplicar(perspectiva([0.5, 0.25], 2, 50), [5, 2.5, -10]);
    expect([x, y]).toEqual([1, 1]);
  });

  it('multiplicar dos matrices es aplicar primero la segunda y luego la primera', () => {
    const [a, b] = [luz([1, 2, 3], [0, 1, 0], 4, 9), vista(ejesDe(25, 50))];
    fc.assert(
      fc.property(vector, (donde) => {
        const { x, y, z } = aplicar(b, donde);
        const seguidas = aplicar(a, [x, y, z]);
        const juntas = aplicar(producto(a, b), donde);
        cerca([juntas.x, juntas.y, juntas.z], [seguidas.x, seguidas.y, seguidas.z], 3);
      }),
    );
  });
});

describe('la luz', () => {
  const direccion = unidad([-0.5, 0.7, 0.4]);
  const centro: V3 = [2, -1, 3];
  const m = luz(direccion, centro, 5, 20);
  const { derecha, arriba } = ejesHacia(por(direccion, -1));

  it('ve en el centro lo que ilumina, y en el borde lo que está a un radio', () => {
    cerca(Object.values(aplicar(m, centro)), [0, 0, 0, 1], 5);
    const alLado = aplicar(m, suma(centro, por(derecha, 5)));
    cerca([alLado.x, alLado.y, alLado.z], [1, 0, 0], 5);
    const encima = aplicar(m, suma(centro, por(arriba, -5)));
    cerca([encima.x, encima.y, encima.z], [0, -1, 0], 5);
  });

  it('lo que está más cerca de la lámpara queda delante, y lo del fondo, detrás', () => {
    expect(aplicar(m, suma(centro, por(direccion, 20))).z).toBeCloseTo(-1, 5);
    expect(aplicar(m, suma(centro, por(direccion, -20))).z).toBeCloseTo(1, 5);
  });

  it('un punto no se mueve en el mapa si se desplaza a lo largo del rayo', () => {
    const [a, b] = [aplicar(m, [1, 1, 1]), aplicar(m, suma([1, 1, 1], por(direccion, 3)))];
    expect(a.x).toBeCloseTo(b.x, 5);
    expect(a.y).toBeCloseTo(b.y, 5);
  });
});

describe('la cámara', () => {
  it('sube cuando se le da altura y gira hacia la derecha cuando se le dan grados', () => {
    const marco = { ancho: 400, alto: 300 };
    const desde = (grados: number, altura: number): V3 =>
      camaraDe({ mira: [0, 0, 0], distancia: 10, grados, altura }, marco).ojo;
    cerca(desde(0, 30), [0, 5, 10 * Math.cos(Math.PI / 6)]);
    cerca(desde(90, 0), [10, 0, 0]);
    cerca(desde(0, 90), [0, 10, 0]);
  });

  it('abarca lo mismo de alto que el campo que se ha elegido', () => {
    const { semi } = camaraDe({ mira: [0, 0, 0], distancia: 1, grados: 0, altura: 0 }, { ancho: 4, alto: 3 });
    expect(semi[1]).toBeCloseTo(Math.tan(0.23), 12);
    expect(semi[0]).toBeCloseTo((Math.tan(0.23) * 4) / 3, 12);
  });

  it('la claridad de la habitación entra por arriba y un poco por la izquierda', () => {
    expect(CLARIDAD[0]).toBeLessThan(0);
    expect(CLARIDAD[1]).toBeGreaterThan(0.6);
    expect(CLARIDAD[2]).toBeGreaterThan(0.6);
  });
});

describe('repartir puntos', () => {
  it('cae siempre dentro del cuadrado y no deja huecos ni montones', () => {
    const lado = 8;
    const casillas = new Array<number>(lado * lado).fill(0);
    const cuantos = 1024;
    for (let n = 0; n < cuantos; n += 1) {
      const [x, y] = repartida(n);
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThan(1);
      const cual = Math.floor(y * lado) * lado + Math.floor(x * lado);
      casillas[cual] = (casillas[cual] ?? 0) + 1;
    }
    // Tocan 16 a cada casilla, y ninguna se aparta más de tres.
    for (const hay of casillas) expect(Math.abs(hay - cuantos / casillas.length)).toBeLessThanOrEqual(3);
  });

  it('da siempre la misma serie, que empieza en el centro', () => {
    cerca(repartida(0), [0.5, 0.5]);
    cerca(repartida(1), [0.2548776662466927, 0.0698402909980532]);
  });
});
