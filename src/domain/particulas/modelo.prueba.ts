import { describe, expect, it } from 'vitest';
import {
  avanzar,
  avanzarPasos,
  celdaDe,
  celdasPorLadoDe,
  celdasVecinas,
  comprobarPasos,
  CONSTANTES_P,
  crearEstadoInicial,
  empujar,
  huellaCanonico,
  integrar,
  ladoDeCaja,
  ordenarPorCeldas,
  particulasDeCelda,
  rebotar,
  repetir,
  volcarCanonico,
  type Particula,
} from './modelo.ts';

const en = (id: number, x: number, y: number): Particula => ({ id, x, y, vx: 0, vy: 0 });

it('las constantes son las del programa en C', () => {
  expect(CONSTANTES_P).toEqual({
    DENSIDAD: 4,
    RIGIDEZ: 64,
    GRAVEDAD: 1,
    DT: 0.0078125,
    RADIO_DE_CORTE: 1,
    MAXIMO: 16_777_216,
  });
});

describe('la caja y su rejilla', () => {
  it.each([
    [1, 0.5, 1],
    [2, 0.7071067690849304, 1],
    [4, 1, 1],
    [15, 1.9364917278289795, 1],
    [16, 2, 2],
    [4096, 32, 32],
    [5000, 35.35533905029297, 35],
  ])('con %i partículas, el lado es %f y hay %i celdas por lado', (cuantas, lado, celdas) => {
    expect(ladoDeCaja(cuantas)).toBe(lado);
    expect(celdasPorLadoDe(lado)).toBe(celdas);
  });

  it('la celda sale de quitar los decimales, y la última llega hasta la pared', () => {
    expect(celdaDe(0, 0, 4)).toBe(0);
    expect(celdaDe(1.9, 2.3, 4)).toBe(9);
    expect(celdaDe(2.3, 1.9, 4)).toBe(6);
    expect(celdaDe(4.7, 0.2, 4)).toBe(3);
    expect(celdaDe(0.2, 4.7, 4)).toBe(12);
    expect(celdaDe(-0.5, 1, 4)).toBe(4);
    expect(celdaDe(-3, -1, 4)).toBe(0);
  });

  it('las celdas vecinas van por filas, y las de fuera de la caja no están', () => {
    expect(celdasVecinas(4, 3)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(celdasVecinas(0, 3)).toEqual([0, 1, 3, 4]);
    expect(celdasVecinas(5, 3)).toEqual([1, 2, 4, 5, 7, 8]);
    expect(celdasVecinas(8, 3)).toEqual([4, 5, 7, 8]);
    expect(celdasVecinas(13, 5)).toEqual([7, 8, 9, 12, 13, 14, 17, 18, 19]);
    expect(celdasVecinas(0, 1)).toEqual([0]);
  });

  it('el reparto cuenta, acumula y conserva el orden dentro de cada celda', () => {
    const [a, b, c, d] = [en(0, 1.5, 0.5), en(1, 0.5, 1.5), en(2, 1.2, 0.1), en(3, 0.1, 0.1)];
    const rejilla = ordenarPorCeldas([a, b, c, d], 2);
    expect(rejilla).toEqual({
      celdasPorLado: 2,
      celdaDeParticula: [1, 2, 1, 0],
      histograma: [1, 2, 1, 0],
      inicio: [0, 1, 3, 4, 4],
      ordenadas: [d, a, c, b],
    });
    expect(particulasDeCelda(rejilla, 1)).toEqual([a, c]);
    expect(particulasDeCelda(rejilla, 3)).toEqual([]);
  });
});

describe('lo que se empujan dos partículas', () => {
  it('es 64·(1 − r²)² por la distancia en cada eje, y apunta hacia fuera', () => {
    // r² = 0,25: 64 · 0,75² = 36, y 36 · 0,5 = 18.
    expect(empujar(en(0, 1, 1), en(1, 0.5, 1))).toEqual({ fx: 18, fy: 0 });
    expect(empujar(en(0, 1, 1), en(1, 1, 1.5))).toEqual({ fx: 0, fy: -18 });
    // r² = 0,5: 64 · 0,5² = 16, y 16 · 0,5 = 8.
    expect(empujar(en(0, 1, 1), en(1, 1.5, 0.5))).toEqual({ fx: -8, fy: 8 });
  });

  it('justo a la distancia de corte ya no se empujan', () => {
    expect(empujar(en(0, 1, 1), en(1, 2, 1))).toBeNull();
    expect(empujar(en(0, 1, 1), en(1, 1.999, 1))).not.toBeNull();
  });

  it('una que no está en ningún sitio no empuja a nadie, como en C', () => {
    expect(empujar(en(0, 1, 1), en(1, NaN, 1))).toBeNull();
    expect(empujar(en(0, NaN, 1), en(1, 1, 1))).toBeNull();
  });
});

describe('el movimiento', () => {
  it('en la pared, lo que sobra vuelve hacia dentro y la velocidad cambia de signo', () => {
    expect(rebotar(0.5, 1, 2)).toEqual({ x: 0.5, v: 1, reboto: false });
    expect(rebotar(-0.25, -3, 2)).toEqual({ x: 0.25, v: 3, reboto: true });
    expect(rebotar(2.25, 3, 2)).toEqual({ x: 1.75, v: -3, reboto: true });
    expect(rebotar(0, -1, 2)).toEqual({ x: 0, v: -1, reboto: false });
    expect(rebotar(2, 1, 2)).toEqual({ x: 2, v: 1, reboto: false });
  });

  it('si da en las dos paredes en el mismo paso, rebota en las dos', () => {
    expect(rebotar(-3, -1, 2)).toEqual({ x: 1, v: -1, reboto: true });
  });

  it('cambia primero la velocidad y mueve después con la velocidad nueva', () => {
    const p: Particula = { id: 7, x: 1, y: 1, vx: 0.5, vy: -0.25 };
    // Con fuerza (128, 65): vx sube en 128/128 = 1 y vy en (65 − 1)/128 = 0,5.
    expect(integrar({ sobre: p, fx: 128, fy: 65 }, 2)).toEqual({
      id: 7,
      x: 1 + 1.5 / 128,
      y: 1 + 0.25 / 128,
      vx: 1.5,
      vy: 0.25,
    });
  });

  it('cada eje rebota en sus propias paredes', () => {
    expect(integrar({ sobre: { id: 0, x: 0, y: 2, vx: -1, vy: 2 }, fx: 0, fy: 1 }, 2)).toEqual({
      id: 0,
      x: 1 / 128,
      y: 2 - 2 / 128,
      vx: 1,
      vy: -2,
    });
  });

  it('un paso devuelve una caja nueva y deja la anterior como estaba', () => {
    const antes = crearEstadoInicial(16, 2026);
    const copia = structuredClone(antes);
    const despues = avanzar(antes);
    expect(antes).toEqual(copia);
    expect(antes.rejilla).toBeNull();
    expect(despues).toMatchObject({ cuantas: 16, lado: 2, celdasPorLado: 2, semilla: 2026, paso: 1 });
    expect(despues.rejilla).toEqual(ordenarPorCeldas(antes.particulas, 2));
  });

  it('repetir aplica el paso las veces que se pide', () => {
    expect(repetir(1, 5, (n) => n * 2)).toBe(32);
    expect(repetir('igual', 0, () => 'otra')).toBe('igual');
  });
});

describe('los mismos bits que el programa en C', () => {
  // Todo lo que se espera aquí lo escribió ejemplos/particulas/modelo/particulas.c.
  it('cuatro partículas después de un paso, línea a línea', () => {
    expect(volcarCanonico(avanzarPasos(crearEstadoInicial(4, 0), 1).particulas)).toBe(
      [
        '0 3e86bf03 3b972996 bed53263 3f21f796',
        '1 3eef62da 3f0c1a97 3cea1d20 3e924102',
        '2 3ee80e7f 3f1456be beb5a383 be680ba9',
        '3 3f685fa7 3ed161b3 3f0c3386 3dc33ede',
        '',
      ].join('\n'),
    );
  });

  it.each([
    [1, 10, 2026, '07b1d332a2fe27377236426693c78d7a4d7824f56278ec6002997c9946f9ee7b'],
    [4, 0, 2026, 'ab750ddf285c0af45effc95076d90c136ee07fdaf7691495beb1703c6426b212'],
    [16, 10, 2026, '4eed0e45b75b853451e4ed74e1ac148f271e8956f7eb5c8f60d19f0dbb39342b'],
    [64, 20, 2026, 'b424599bc0337bca478f57242a747f36d6052875a6c3c4214c98d3fd9c91bba0'],
  ])(
    'la huella de %i partículas después de %i pasos con la semilla %i',
    (cuantas, pasos, semilla, huella) => {
      expect(huellaCanonico(avanzarPasos(crearEstadoInicial(cuantas, semilla), pasos).particulas)).toBe(
        huella,
      );
    },
  );
});

describe('lo que no se admite', () => {
  it.each([0, -3, 1.5, 16_777_217, Number.NaN])('%f partículas', (cuantas) => {
    expect(() => crearEstadoInicial(cuantas, 0)).toThrow(
      new RangeError(`El número de partículas tiene que ser un entero de 1 a 16777216, y es ${cuantas}`),
    );
  });

  it.each([-1, 2.5, 4_294_967_296])('la semilla %f', (semilla) => {
    expect(() => crearEstadoInicial(4, semilla)).toThrow(
      new RangeError(`La semilla tiene que ser un entero de 0 a 4294967295, y es ${semilla}`),
    );
  });

  it('un número de pasos negativo, con decimales o de más de mil millones', () => {
    expect(() => avanzarPasos(crearEstadoInicial(1, 0), -1)).toThrow(
      'El número de pasos tiene que ser un entero de 0 a 1000000000, y es -1',
    );
    expect(() => {
      comprobarPasos(0.5);
    }).toThrow(RangeError);
    expect(() => {
      comprobarPasos(1_000_000_001);
    }).toThrow(RangeError);
  });

  it('los extremos sí', () => {
    expect(crearEstadoInicial(1, 4_294_967_295).particulas).toHaveLength(1);
    expect(() => {
      comprobarPasos(1_000_000_000);
    }).not.toThrow();
  });
});
