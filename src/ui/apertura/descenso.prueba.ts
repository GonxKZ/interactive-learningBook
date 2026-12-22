import { describe, expect, it } from 'vitest';
import { anchoDelCuadro, colocar, curva, desdeNivel, ejesEn, filmar } from './descenso.ts';
import type { Escalon, Mirada, Parada } from './descenso.ts';

/** De una sala de diez metros a la puerta de un transistor, con los tamaños de la película. */
const ESCALERA: readonly Escalon[] = [
  { metros: 1, en: [0, 0, 0] },
  { metros: 1e-2, en: [3.217, 0.74, -1.881] },
  { metros: 1e-3, en: [-11.3, 4.1, 6.7] },
  { metros: 1e-6, en: [41.27, 9.3, -3.3] },
  { metros: 1e-9, en: [-1373.7, 210.4, 2811.9] },
];
const enElFondo: Mirada = { nivel: 4, mira: [12.5, -3.25, 0.5], distancia: 14, grados: -30, altura: 20 };

describe('desdeNivel', () => {
  it('sube hasta la sala y vuelve al átomo sin perder más de una milésima de nanómetro', () => {
    const vuelta = desdeNivel(ESCALERA, desdeNivel(ESCALERA, enElFondo, 0), 4);
    for (const [i, v] of enElFondo.mira.entries()) expect(vuelta.mira[i]).toBeCloseTo(v, 5);
    expect(vuelta.distancia).toBeCloseTo(14, 9);
  });

  it('avisa si se le pide un nivel que no hay', () => {
    expect(() => desdeNivel(ESCALERA, enElFondo, 9)).toThrow(RangeError);
  });
});

describe('colocar', () => {
  it('da a la tarjeta números pequeños para el nivel en el que se está', () => {
    const [ultimo] = colocar(ESCALERA, enElFondo).slice(-1);
    expect(ultimo?.nivel).toBe(4);
    expect(Math.max(...(ultimo?.origen ?? []).map(Math.abs))).toBeLessThan(2);
  });

  it('se salta la sala cuando se está dentro del transistor', () => {
    expect(colocar(ESCALERA, enElFondo).map(({ nivel }) => nivel)).toEqual([3, 4]);
  });
});

describe('anchoDelCuadro', () => {
  it('a un metro, con noventa grados de campo, se ven dos metros de alto y el doble en un cuadro el doble de ancho', () => {
    const aUnMetro: Mirada = { nivel: 1, mira: [0, 0, 0], distancia: 100, grados: 0, altura: 0 };
    expect(anchoDelCuadro(ESCALERA, aUnMetro, Math.PI / 2, 1)).toBeCloseTo(2, 12);
    expect(anchoDelCuadro(ESCALERA, aUnMetro, Math.PI / 2, 2)).toBeCloseTo(4, 12);
  });
});

describe('curva', () => {
  const pasa = curva([
    [0, 0],
    [1, 5],
    [2, 5],
    [4, -3],
    [5, -3.5],
  ]);

  it('pasa por todos los puntos y no se pasa de ninguno', () => {
    expect([0, 1, 2, 4, 5].map(pasa)).toEqual([0, 5, 5, -3, -3.5]);
    for (let t = 0; t <= 5; t += 0.01) {
      expect(pasa(t)).toBeLessThanOrEqual(5 + 1e-12);
      expect(pasa(t)).toBeGreaterThanOrEqual(-3.5 - 1e-12);
    }
    expect(pasa(1.5)).toBe(5);
  });

  it('se queda en los extremos fuera de su intervalo', () => {
    expect([pasa(-9), pasa(99)]).toEqual([0, -3.5]);
  });
});

describe('filmar', () => {
  const paradas: readonly Parada[] = [
    { t: 0, nivel: 0, mira: [0, 1, 0], distancia: 12, grados: 0, altura: 35 },
    { t: 4, nivel: 1, mira: [0, 0, 0], distancia: 90, grados: -10, altura: 30, para: 1 },
    { t: 9, nivel: 2, mira: [41, 9, -3], distancia: 160, grados: -28, altura: 35, para: 1 },
    { t: 14, ...enElFondo, para: 2 },
    { t: 20, nivel: 0, mira: [0, 1, 0], distancia: 12, grados: 0, altura: 35 },
  ];
  const camara = filmar(ESCALERA, paradas);
  const enMetros = (t: number): Mirada => desdeNivel(ESCALERA, camara(t), 0);

  it('se queda quieta de verdad en las paradas', () => {
    const antes = desdeNivel(ESCALERA, camara(14.6), 4),
      despues = desdeNivel(ESCALERA, camara(15.4), 4);
    expect(despues.distancia).toBeCloseTo(antes.distancia, 9);
    for (const i of [0, 1, 2] as const) expect(despues.mira[i]).toBeCloseTo(antes.mira[i], 4);
    expect(antes.mira[0]).toBeCloseTo(12.5, 2);
  });

  it('no da saltos: en un sesentavo de segundo el cuadro se corre menos de una décima parte y crece menos de un 17 %', () => {
    for (let t = 0; t < 20; t += 1 / 60) {
      const a = enMetros(t),
        b = enMetros(t + 1 / 60);
      const corre = Math.hypot(...a.mira.map((v, i) => v - (b.mira[i] ?? 0)));
      expect(corre / Math.min(a.distancia, b.distancia)).toBeLessThan(0.1);
      expect(Math.abs(Math.log(a.distancia / b.distancia))).toBeLessThan(0.16);
    }
  });

  it('da siempre lo mismo para el mismo instante, en cualquier orden', () => {
    const ida = [3, 9.7, 13.2].map(camara);
    expect([13.2, 9.7, 3].map(camara).reverse()).toEqual(ida);
  });
});

describe('el vuelco', () => {
  /** Un módulo de pie en su placa, y el chip que lleva soldado, descrito tumbado. */
  const depie: readonly Escalon[] = [
    { metros: 1e-3, en: [0, 0, 0] },
    { metros: 1e-3, en: [0, 19, -66], vuelca: true },
    { metros: 1e-6, en: [9.5, 1.27, -2] },
  ];
  const deFrente: Mirada = { nivel: 0, mira: [0, 19, -60], distancia: 175, grados: 0, altura: 4 };

  it('lo que está delante del módulo queda por encima del chip', () => {
    const dentro = desdeNivel(depie, deFrente, 1);
    expect(dentro.mira.map((v) => v + 0)).toEqual([0, 6, 0]);
    expect(dentro.altura).toBe(94);
    expect(desdeNivel(depie, dentro, 0)).toEqual(deFrente);
  });

  it('la cámara mira al mismo sitio se escriba donde se escriba', () => {
    const dentro = desdeNivel(depie, deFrente, 2);
    const [a, b] = [ejesEn(depie, deFrente, 2), ejesEn(depie, dentro, 2)];
    for (const eje of ['derecha', 'arriba', 'adelante'] as const) {
      for (const i of [0, 1, 2] as const) expect(a[eje][i]).toBeCloseTo(b[eje][i], 12);
    }
  });

  it('pasa de pared a suelo sin que la imagen dé un salto', () => {
    const camara = filmar(depie, [
      { t: 0, ...deFrente, grados: -20, altura: 20 },
      { t: 2, ...deFrente, para: 1 },
      { t: 6, nivel: 2, mira: [40, 0, 10], distancia: 60, grados: -28, altura: 24, para: 1 },
    ]);
    for (let t = 0; t < 7; t += 1 / 60) {
      const a = ejesEn(depie, camara(t), 2),
        b = ejesEn(depie, camara(t + 1 / 60), 2);
      for (const eje of ['derecha', 'arriba', 'adelante'] as const) {
        expect(Math.hypot(...a[eje].map((v, i) => v - (b[eje][i] ?? 0)))).toBeLessThan(0.05);
      }
    }
  });

  it('avisa si el suelo cambia sin estar de frente, porque la imagen giraría de golpe', () => {
    const alChip: Parada = { t: 6, nivel: 2, mira: [40, 0, 10], distancia: 60, grados: -28, altura: 24 };
    const deLado: Parada = { t: 2, ...deFrente, grados: 25 };
    expect(() => filmar(depie, [deLado, alChip])).toThrow('En el segundo 2 cambia el suelo');
    expect(() => filmar(depie, [{ ...alChip, t: 0 }, deLado])).toThrow(RangeError);
    // Entre dos niveles con el mismo suelo da igual cómo se mire.
    expect(() => filmar(depie, [{ ...alChip, t: 0, nivel: 1 }, alChip])).not.toThrow();
  });
});
