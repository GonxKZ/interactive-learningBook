import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  consumo,
  FRECUENCIA_MAXIMA,
  MAXIMO_DE_NUCLEOS,
  PASO,
  trabajoPorSegundo,
} from '#dominio/instrumentos/ins-frecuencia-y-potencia/modelo.ts';
import { aletasDe, ALTO, ANCHO, caminoDe, curvaDelTecho, pilaDe, trazoDelTecho } from './geometria.ts';

const LIMITE = 65_000;
const ajuste = fc.record({
  nucleos: fc.integer({ min: 1, max: MAXIMO_DE_NUCLEOS }),
  frecuencia: fc.integer({ min: 1, max: FRECUENCIA_MAXIMA / PASO }).map((pasos) => pasos * PASO),
  limite: fc.constant(LIMITE),
});
const puntosDe = (trazo: string): readonly (readonly number[])[] =>
  [...trazo.matchAll(/[ML]([\d.]+) (-?[\d.]+)/gu)].map(([, x, y]) => [Number(x), Number(y)]);

describe('la pila', () => {
  test.prop([ajuste])('ocupa los vatios que gasta, y hasta el techo, los del disipador', (estado) => {
    const { ancho, entera, techo, tabla, trabajo } = pilaDe(estado);
    expect(ancho * entera * 10).toBeCloseTo(consumo(estado).total / 1000, 6);
    expect(ancho * techo * 10).toBeCloseTo(LIMITE / 1000, 6);
    expect(tabla * estado.nucleos).toBeCloseTo(trabajoPorSegundo(estado) / 1000, 6);
    expect(trabajo).toBeLessThan(entera);
  });

  test.prop([ajuste])('pasa del techo cuando no cabe, y nunca es más ancha que el papel', (estado) => {
    const { ancho, entera, techo, cabe } = pilaDe(estado);
    expect(ancho).toBeLessThanOrEqual(ANCHO);
    expect(entera <= techo).toBe(cabe);
    // Si cabe, además entra entera en el papel.
    if (cabe) expect(entera).toBeLessThanOrEqual(ALTO);
  });
});

describe('el disipador', () => {
  it('en toda la curva caben los mismos vatios, y acaba en la orilla del papel', () => {
    const curva = curvaDelTecho(LIMITE);
    for (const [ancho, alto] of curva) expect(ancho * alto * 10).toBeCloseTo(65, 6);
    expect(curva[0]?.[1]).toBeCloseTo(ALTO, 6);
    expect(curva.at(-1)?.[0]).toBeCloseTo(ANCHO, 6);
    expect(trazoDelTecho(LIMITE)).toMatch(/^M0\.464 0L/u);
  });

  it('cada aleta cuelga de arriba y acaba en la curva', () => {
    const aletas = puntosDe(aletasDe(LIMITE));
    expect(aletas).toHaveLength(2 * (curvaDelTecho(LIMITE).length - 2));
    expect(aletas.every(([, y], cual) => (cual % 2 === 0 ? y === 0 : (y ?? 0) > 0))).toBe(true);
  });
});

describe('el camino al subir la frecuencia', () => {
  it('va recto hacia arriba mientras basta con la tensión mínima, y luego se tuerce', () => {
    const anchos = puntosDe(caminoDe({ nucleos: 1, limite: LIMITE })).map(([x]) => x);
    // De 0,2 a 2 GHz son diez pasos con la misma tensión.
    expect(new Set(anchos.slice(0, 10)).size).toBe(1);
    expect(new Set(anchos.slice(9)).size).toBe(anchos.length - 9);
    expect(anchos.at(-1)).toBeCloseTo(ANCHO, 2);
  });

  it('se corta en el borde del papel, y si ya empieza fuera no se dibuja', () => {
    const deCuatro = puntosDe(caminoDe({ nucleos: 4, limite: LIMITE }));
    expect(deCuatro.at(-1)?.[1]).toBe(0);
    expect(caminoDe({ nucleos: 200, limite: LIMITE })).toBe('');
  });
});
