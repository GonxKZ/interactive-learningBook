import { describe, expect, it } from 'vitest';
import { crearAzar } from '#dominio/azar/azar.ts';
import {
  avanzar,
  avanzarPasos,
  avanzarTerceraLey,
  avanzarTodosLosPares,
  bitsDeFloat,
  calcularFuerzasRejilla,
  celdaDe,
  celdasPorLadoDe,
  compararEstados,
  CONSTANTES_P,
  cotaSuma,
  crearEstadoInicial,
  empujar,
  hexDeFloat,
  huellaCanonico,
  ladoDeCaja,
  ordenarPorCeldas,
  paresInteractuantes,
  partirBitsFloat32,
  rebotar,
  simularCarrilesSimd,
  simularRapido,
  uniforme,
  VERSIONES_P,
  volcarCanonico,
} from './modelo.ts';

describe('constantes y geometría del modelo P', () => {
  it('fija las constantes exactas del modelo cerrado', () => {
    expect(CONSTANTES_P).toEqual({
      DENSIDAD: 4,
      RIGIDEZ: 64,
      GRAVEDAD: 1,
      DT: 1 / 128,
      RADIO_DE_CORTE: 1,
      MAXIMO: 1 << 24,
    });
    expect(VERSIONES_P.map((v) => v.id)).toEqual([
      'P0',
      'P1',
      'P1p',
      'P2',
      'P3',
      'P4',
      'P5',
      'P6',
      'P7',
      'P8',
      'P9',
      'P10',
    ]);
  });

  it('calcula el lado en float32 y al menos una celda por lado', () => {
    expect(ladoDeCaja(1)).toBe(0.5);
    expect(celdasPorLadoDe(ladoDeCaja(1))).toBe(1);
    expect(ladoDeCaja(4)).toBe(1);
    expect(celdasPorLadoDe(ladoDeCaja(4))).toBe(1);
    expect(ladoDeCaja(16)).toBe(2);
    expect(celdasPorLadoDe(ladoDeCaja(16))).toBe(2);
    expect(ladoDeCaja(4096)).toBe(32);
    expect(celdasPorLadoDe(ladoDeCaja(4096))).toBe(32);
  });

  it('encierra cada coordenada en su celda y acota los bordes', () => {
    expect(celdaDe(0, 0, 4)).toBe(0);
    expect(celdaDe(1.9, 2.3, 4)).toBe(2 * 4 + 1);
    expect(celdaDe(4.0, 4.0, 4)).toBe(3 * 4 + 3);
    expect(celdaDe(-0.5, -1.0, 4)).toBe(0);
  });

  it('rechaza parámetros fuera de rango', () => {
    expect(() => crearEstadoInicial(0, 0)).toThrow(RangeError);
    expect(() => crearEstadoInicial(-3, 0)).toThrow(RangeError);
    expect(() => crearEstadoInicial(1.5, 0)).toThrow(RangeError);
    expect(() => crearEstadoInicial(CONSTANTES_P.MAXIMO + 1, 0)).toThrow(RangeError);
    expect(() => crearEstadoInicial(4, -1)).toThrow(RangeError);
    expect(() => crearEstadoInicial(4, 0x1_0000_0000)).toThrow(RangeError);
    expect(() => crearEstadoInicial(4, 2.5)).toThrow(RangeError);
    const inicial = crearEstadoInicial(4, 0);
    expect(() => avanzarPasos(inicial, -1)).toThrow(RangeError);
    expect(() => avanzarPasos(inicial, 1.5)).toThrow(RangeError);
    expect(() => simularRapido(4, -1, 0)).toThrow(RangeError);
  });
});

describe('representación binaria IEEE 754 y generador uniforme', () => {
  it('extrae los 32 bits exactos, incluido el signo del cero negativo', () => {
    expect(bitsDeFloat(0)).toBe(0x00000000);
    expect(bitsDeFloat(-0)).toBe(0x80000000);
    expect(hexDeFloat(1)).toBe('3f800000');
    expect(hexDeFloat(-1.5)).toBe('bfc00000');
    expect(partirBitsFloat32(-1.5)).toEqual({
      signo: 1,
      exponente: 127,
      mantisa: 0x400000,
      bits: 0xbfc00000,
      hex: 'bfc00000',
    });
    expect(partirBitsFloat32(1)).toEqual({
      signo: 0,
      exponente: 127,
      mantisa: 0,
      bits: 0x3f800000,
      hex: '3f800000',
    });
  });

  it('genera valores en [0, 1) con los 24 bits altos de mulberry32', () => {
    const t1 = uniforme(crearAzar(0));
    const t2 = uniforme(t1.azar);
    expect(t1.valor).toBeGreaterThanOrEqual(0);
    expect(t1.valor).toBeLessThan(1);
    expect(t1.valor).toBe(Math.fround(t1.valor));
    expect(t2.valor).not.toBe(t1.valor);
  });
});

describe('fuerza, rebote y cota numérica', () => {
  it('empuja solo cuando r² < 1 y deja el acumulador intacto fuera del corte', () => {
    const a = { id: 0, x: 0.5, y: 0.5, vx: 0, vy: 0 };
    const cerca = { id: 1, x: 0.25, y: 0.5, vx: 0, vy: 0 };
    const lejos = { id: 2, x: 1.5, y: 0.5, vx: 0, vy: 0 };

    const activo = empujar(a, cerca, 0, 0);
    expect(activo.interactua).toBe(true);
    expect(activo.r2).toBe(Math.fround(0.0625));
    expect(activo.fx).toBeGreaterThan(0);
    expect(activo.fy).toBe(0);

    // Con acumulador -0.0, no interactuar conserva el bit de signo de -0.0.
    const inactivo = empujar(a, lejos, -0, -0);
    expect(inactivo.interactua).toBe(false);
    expect(bitsDeFloat(inactivo.fx)).toBe(0x80000000);
    expect(bitsDeFloat(inactivo.fy)).toBe(0x80000000);
  });

  it('refleja posición y velocidad en las dos paredes y no toca el interior', () => {
    expect(rebotar(0.5, 1, 2)).toEqual({ x: 0.5, v: 1, reboto: false });
    expect(rebotar(-0.25, -2, 2)).toEqual({ x: 0.25, v: 2, reboto: true });
    expect(rebotar(2.25, 2, 2)).toEqual({ x: 1.75, v: -2, reboto: true });
    const ceroNeg = rebotar(-0, 1, 2);
    expect(ceroNeg.reboto).toBe(false);
    expect(bitsDeFloat(ceroNeg.x)).toBe(0x80000000);
  });

  it('calcula la cota de error de suma γ_n · Σ|f| con u = 2⁻²⁴', () => {
    expect(cotaSuma(0, 10)).toBe(0);
    const u = 2 ** -24;
    const n = 10;
    const esperado = ((n * u) / (1 - n * u)) * 5;
    expect(cotaSuma(n, 5)).toBeCloseTo(esperado, 12);
    expect(() => cotaSuma(-1, 1)).toThrow(RangeError);
  });
});

describe('equivalencia bit a bit con la versión de referencia en C', () => {
  // Estas salidas y huellas salen de compilar y ejecutar ejemplos/particulas/modelo/particulas.c
  // con GCC 15.2 (-std=c23 -O2 -ffp-contract=off) y Clang 21 (-std=c23 -O2 -ffp-contract=off).
  it('escribe exactamente las cuatro líneas hexadecimales de C para N=4, 1 paso, semilla 0', () => {
    const estado = avanzarPasos(crearEstadoInicial(4, 0), 1);
    expect(volcarCanonico(estado.particulas)).toBe(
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
    'coincide en SHA-256 con C para N=%i, %i pasos y semilla %i',
    (cuantas, pasos, semilla, huellaEsperada) => {
      const estado = avanzarPasos(crearEstadoInicial(cuantas, semilla), pasos);
      expect(huellaCanonico(estado.particulas)).toBe(huellaEsperada);
      expect(simularRapido(cuantas, pasos, semilla).huella).toBe(huellaEsperada);
    },
  );

  it('el motor rápido en arrays tipados iguala la huella de C para N=4096 tras 20 y 100 pasos', () => {
    expect(simularRapido(4096, 20, 2026).huella).toBe(
      'a9d59a574a9a423d1d833b176b655082fb0d500d2165f8b870107b0b68a71342',
    );
    expect(simularRapido(4096, 100, 2026).huella).toBe(
      'a9045e7c602e54024c5229d7d4fa7b1d3642f290700b121ddb4d8e64fb687472',
    );
  });
});

describe('versiones P0, P1, P6 (máscaras SIMD) y P10', () => {
  it('P0 y P1 ven exactamente los mismos pares que interactúan y difieren solo en el redondeo de la suma', () => {
    const inicial = crearEstadoInicial(64, 2026);
    const rejilla = ordenarPorCeldas(inicial.particulas, inicial.celdasPorLado);
    const pares = paresInteractuantes(inicial.particulas, rejilla);
    expect(pares.porRejilla).toEqual(pares.todos);

    const p0 = avanzarTodosLosPares(inicial);
    const p1 = avanzar(inicial);
    const comparacion = compararEstados(p0.particulas, p1.particulas);
    expect(comparacion.maximaDiferenciaPosicion).toBeLessThan(1e-6);
    expect(comparacion.maximaDiferenciaVelocidad).toBeLessThan(1e-5);
  });

  it('P10 (tercera ley) se mantiene dentro de la tolerancia frente a P1 en un paso', () => {
    const inicial = crearEstadoInicial(64, 2026);
    const p1 = avanzar(inicial);
    const p10 = avanzarTerceraLey(inicial);
    const comparacion = compararEstados(p1.particulas, p10.particulas);
    expect(comparacion.maximaDiferenciaPosicion).toBeLessThan(1e-6);
    expect(comparacion.maximaDiferenciaVelocidad).toBeLessThan(1e-5);
  });

  it('calcula bloques de 16 carriles SIMD y apaga los carriles de la cola y de la propia partícula', () => {
    const inicial = crearEstadoInicial(32, 2026);
    const rejilla = ordenarPorCeldas(inicial.particulas, inicial.celdasPorLado);
    const celdaNoVacia = rejilla.histograma.findIndex((n) => n > 0);
    expect(celdaNoVacia).toBeGreaterThanOrEqual(0);
    const bloques = simularCarrilesSimd(
      rejilla.ordenadas,
      rejilla.inicio,
      rejilla.celdasPorLado,
      celdaNoVacia,
    );
    expect(bloques.length).toBeGreaterThan(0);
    const primero = bloques[0];
    expect(primero?.ancho).toBe(16);
    expect(primero?.carrilesValidos).toBeLessThanOrEqual(16);
    expect(primero?.carrilesValidos).toBeGreaterThan(0);
    // Una celda vacía produce cero bloques.
    const vacia = rejilla.histograma.findIndex((n) => n === 0);
    if (vacia >= 0) {
      expect(simularCarrilesSimd(rejilla.ordenadas, rejilla.inicio, rejilla.celdasPorLado, vacia)).toEqual(
        [],
      );
    }
  });

  it('cuenta los pares revisados y activos al calcular fuerzas con la rejilla', () => {
    const inicial = crearEstadoInicial(16, 2026);
    const rejilla = ordenarPorCeldas(inicial.particulas, inicial.celdasPorLado);
    const fuerzas = calcularFuerzasRejilla(rejilla.ordenadas, rejilla.inicio, rejilla.celdasPorLado);
    expect(fuerzas.fx).toHaveLength(16);
    expect(fuerzas.fy).toHaveLength(16);
    expect(fuerzas.paresRevisados).toBeGreaterThanOrEqual(fuerzas.paresActivos);
  });

  it('informa de partículas faltantes o tamaños distintos al comparar dos estados', () => {
    const a = [
      { id: 0, x: 0.5, y: 0.5, vx: 0, vy: 0 },
      { id: 1, x: 0.2, y: 0.3, vx: 0, vy: 0 },
    ];
    const b = [{ id: 0, x: 0.5, y: 0.5, vx: 0, vy: 0 }];
    const faltante = compararEstados(a, b);
    expect(faltante.igualesBitABit).toBe(false);
    expect(faltante.particulasDistintas).toBe(1);
    expect(faltante.componentesDistintas).toBe(4);
    expect(compararEstados(b, a).igualesBitABit).toBe(false);
  });

  it('devuelve lista vacía al simular carriles SIMD en una celda vacía', () => {
    const particulas = [{ id: 0, x: 0.2, y: 0.2, vx: 0, vy: 0 }];
    const rejilla = ordenarPorCeldas(particulas, 2);
    expect(simularCarrilesSimd(rejilla.ordenadas, rejilla.inicio, 2, 3)).toEqual([]);
  });
});
