import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  aLaCaja,
  aPantalla,
  bytesEnPantalla,
  celdaEnPantalla,
  direccionEn,
  fronteraEntreHilos,
  hiloHasta,
  juntarSeguidos,
  lineaEnPantalla,
  planoDeLaCaja,
  planoDeLaMemoria,
  radioDelPunto,
  tramaPara,
} from './geometria.ts';

const caja = planoDeLaCaja({ x: 10, y: 20, ancho: 400, alto: 400 }, 4);

describe('la caja', () => {
  it('tiene el origen abajo a la izquierda', () => {
    expect(aPantalla(caja, 0, 0)).toEqual([10, 420]);
    expect(aPantalla(caja, 4, 4)).toEqual([410, 20]);
    expect(aPantalla(caja, 1, 3)).toEqual([110, 120]);
  });

  test.prop([fc.double({ min: 0, max: 4, noNaN: true }), fc.double({ min: 0, max: 4, noNaN: true })])(
    'del punto dibujado se vuelve al de la caja',
    (x, y) => {
      const [a, b] = aLaCaja(caja, ...aPantalla(caja, x, y));
      expect(a).toBeCloseTo(x, 9);
      expect(b).toBeCloseTo(y, 9);
    },
  );

  it('las celdas van por filas de abajo arriba, y la última llega hasta la pared', () => {
    expect(celdaEnPantalla(caja, 0, 4)).toEqual({ x: 10, y: 320, ancho: 100, alto: 100 });
    expect(celdaEnPantalla(caja, 5, 4)).toEqual({ x: 110, y: 220, ancho: 100, alto: 100 });
    // Con una caja de lado 2,5 hay dos celdas por lado, y la segunda mide 1,5.
    const otra = planoDeLaCaja({ x: 0, y: 0, ancho: 250, alto: 250 }, 2.5);
    expect(celdaEnPantalla(otra, 3, 2)).toEqual({ x: 100, y: 0, ancho: 150, alto: 150 });
  });

  it('la frontera de un hilo es una recta si la fila está entera, y un escalón si no', () => {
    expect(fronteraEntreHilos(caja, 8, 4)).toEqual([
      [10, 220],
      [410, 220],
    ]);
    expect(fronteraEntreHilos(caja, 6, 4)).toEqual([
      [10, 220],
      [210, 220],
      [210, 320],
      [410, 320],
    ]);
    // En la fila de arriba, el escalón sale de la pared.
    expect(fronteraEntreHilos(caja, 14, 4)).toEqual([
      [210, 20],
      [210, 120],
      [410, 120],
    ]);
  });
});

describe('la memoria', () => {
  const marco = { x: 100, y: 50, ancho: 640, alto: 300 };

  it('con pocas líneas cabe en una columna, y las líneas no pasan de su alto máximo', () => {
    const plano = planoDeLaMemoria(marco, 10);
    expect(plano).toMatchObject({ columnas: 1, lineasPorColumna: 10, pasoAlto: 15, anchoDeLinea: 640 });
    expect(lineaEnPantalla(plano, 3)).toMatchObject({ x: 100, y: 95, ancho: 640 });
  });

  it('con muchas se reparte en columnas, de arriba abajo', () => {
    const plano = planoDeLaMemoria(marco, 250);
    expect(plano.columnas).toBe(3);
    expect(plano.lineasPorColumna).toBe(84);
    expect(lineaEnPantalla(plano, 84).y).toBe(50);
    expect(lineaEnPantalla(plano, 84).x).toBeCloseTo(100 + plano.pasoAncho, 9);
  });

  test.prop([fc.integer({ min: 1, max: 20_000 })])('todas las líneas caen dentro del marco', (lineas) => {
    const plano = planoDeLaMemoria(marco, lineas);
    for (const linea of [0, Math.floor(lineas / 2), lineas - 1]) {
      const { x, y, ancho, alto } = lineaEnPantalla(plano, linea);
      expect(x).toBeGreaterThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(50);
      expect(x + ancho).toBeLessThanOrEqual(740 + 1e-6);
      expect(y + alto).toBeLessThanOrEqual(350 + 1e-6);
      expect(ancho).toBeGreaterThan(0);
      expect(alto).toBeGreaterThan(0);
    }
  });

  it('unos bytes que cruzan de línea ocupan dos rectángulos', () => {
    const plano = planoDeLaMemoria(marco, 10);
    const [uno, dos, ...mas] = bytesEnPantalla(plano, 60, 12);
    expect(uno).toMatchObject({ x: 700, y: 50, ancho: 40 });
    expect(dos).toMatchObject({ x: 100, y: 65, ancho: 80 });
    expect(mas).toEqual([]);
  });

  test.prop([fc.integer({ min: 1, max: 800 }), fc.nat()])(
    'del centro de un byte dibujado se vuelve a su dirección',
    (lineas, semilla) => {
      const plano = planoDeLaMemoria(marco, lineas);
      const direccion = semilla % (64 * lineas);
      for (const { x, y, ancho, alto } of bytesEnPantalla(plano, direccion, 1)) {
        expect(direccionEn(plano, [x + ancho / 2, y + alto / 2])).toBe(direccion);
      }
    },
  );

  it('fuera del dibujo, o entre dos columnas, no hay ningún byte', () => {
    const plano = planoDeLaMemoria(marco, 250);
    expect(direccionEn(plano, [99, 60])).toBeNull();
    expect(direccionEn(plano, [741, 60])).toBeNull();
    expect(direccionEn(plano, [120, 49])).toBeNull();
    expect(direccionEn(plano, [120, 351])).toBeNull();
    expect(direccionEn(plano, [100 + plano.pasoAncho - 1, 60])).toBeNull();
  });

  it('junta los campos seguidos de una misma línea', () => {
    const [a, b, c] = [
      { x: 0, y: 0, ancho: 4, alto: 5 },
      { x: 4, y: 0, ancho: 4, alto: 5 },
      { x: 12, y: 0, ancho: 4, alto: 5 },
    ];
    expect(juntarSeguidos([a, b, c])).toEqual([{ x: 0, y: 0, ancho: 8, alto: 5 }, c]);
    expect(juntarSeguidos([a, { ...b, y: 6 }])).toHaveLength(2);
  });

  it('el hilo sale de la partícula y llega al borde de sus bytes', () => {
    const hilo = hiloHasta([10, 10], { x: 110, y: 50, ancho: 8, alto: 6 });
    expect(hilo).toEqual([
      [10, 10],
      [60, 10],
      [60, 53],
      [110, 53],
    ]);
  });
});

describe('los tamaños', () => {
  it('un punto se ve con diez mil partículas y no tapa a las demás con una', () => {
    expect(radioDelPunto(5.6)).toBe(1);
    expect(radioDelPunto(280)).toBe(7);
  });

  it('las rayas se separan un número entero de píxeles, y con celdas diminutas no hay', () => {
    expect(tramaPara(140)?.entreRayas).toBe(5);
    expect(tramaPara(17.5)?.entreRayas).toBe(4);
    expect(tramaPara(11.2)).toBeNull();
  });
});
