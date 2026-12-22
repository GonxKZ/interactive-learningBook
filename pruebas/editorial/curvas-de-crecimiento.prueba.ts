import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-curvas-de-crecimiento/lamina.ts';
import {
  altura,
  alturaDelPlazo,
  estadoDelPaso,
  INICIAL,
  medida,
  montaje,
  PLAZOS,
  TAMANOS,
  TECHO,
  VELOCIDADES,
} from '#contenido/laminas/lam-curvas-de-crecimiento/montaje.ts';
import type { Estado, Orden } from '#contenido/laminas/lam-curvas-de-crecimiento/montaje.ts';

const TODOS: readonly Estado[] = TAMANOS.flatMap((n) => VELOCIDADES.map((velocidad) => ({ n, velocidad })));

const plazo = (id: string, velocidad = 1): number =>
  alturaDelPlazo(PLAZOS.find((uno) => uno.id === id)?.segundos ?? 0, velocidad);

describe('las alturas', () => {
  it('cada centímetro es diez veces más pasos', () => {
    expect(altura('n', 1000)).toBeCloseTo(3);
    expect(altura('n-cuadrado', 1000)).toBeCloseTo(6);
    expect(altura('n-log-n', 1_000_000)).toBeCloseTo(Math.log10(1e6 * Math.log2(1e6)));
    expect(altura('dos-elevado-a-n', 50)).toBeCloseTo(Math.log10(2 ** 50));
  });

  it('en la de 2ⁿ, doblar los datos dobla la altura', () => {
    expect(altura('dos-elevado-a-n', 200)).toBeCloseTo(2 * altura('dos-elevado-a-n', 100));
  });

  it('con 61 datos no llega al siglo y con 62 lo pasa', () => {
    expect(altura('dos-elevado-a-n', 61)).toBeLessThan(plazo('siglo'));
    expect(altura('dos-elevado-a-n', 62)).toBeGreaterThan(plazo('siglo'));
  });

  it('una máquina mil veces más rápida sube los plazos tres centímetros', () => {
    expect(plazo('segundo')).toBeCloseTo(9);
    expect(plazo('segundo', 1000)).toBeCloseTo(12);
    expect(altura('n-cuadrado', 1_000_000)).toBeCloseTo(plazo('segundo', 1000));
  });

  it('las medidas que no caben se dicen en metros o en kilómetros', () => {
    expect([2, 15.05, 301, 301_030].map(medida)).toEqual(['2 cm', '15 cm', '3 m', '3 km']);
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(INICIAL).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('cada número de la regla está a la altura que dice', () => {
    const { solidos } = montaje(INICIAL);
    for (let exponente = 3; exponente <= TECHO; exponente += 3)
      expect(solidos.find(({ id }) => id === `regla-${String(exponente)}`)?.en[1]).toBe(exponente);
  });

  it('no repite nombres y ninguna torre pasa del techo', () => {
    for (const estado of TODOS) {
      const { solidos } = montaje(estado);
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
      for (const solido of solidos) {
        if (solido.id.startsWith('torre-') && 'mide' in solido)
          expect(solido.mide[1]).toBeLessThanOrEqual(TECHO);
      }
    }
  });

  it('la torre que no cabe se rompe por arriba y dice cuánto mediría', () => {
    const { solidos } = montaje({ n: 1000, velocidad: 1 });
    expect(solidos.filter(({ id }) => id.startsWith('roto-dos-elevado-a-n'))).toHaveLength(4);
    const letrero = solidos.find(({ id }) => id === 'letrero-dos-elevado-a-n');
    expect(letrero?.impresos?.map(({ texto }) => texto)).toEqual(['2ⁿ', '3 m']);
  });
});

describe('los recorridos', () => {
  it('cada paso habla de algo que está dibujado en ese momento', () => {
    for (const { id, pasos } of lamina.recorridos)
      for (const [paso, { pieza }] of pasos.entries())
        expect(montaje(estadoDelPaso(id, paso)).solidos.map((uno) => uno.pieza)).toContain(pieza);
  });

  it('las torres miden lo que dice cada paso', () => {
    const torre = (paso: number, orden: Orden): number =>
      altura(orden, estadoDelPaso('de-diez-a-un-millon', paso).n);
    expect(torre(0, 'dos-elevado-a-n')).toBeCloseTo(3, 1);
    expect(torre(1, 'n-cuadrado')).toBeCloseTo(4);
    expect(torre(2, 'dos-elevado-a-n')).toBeGreaterThan(TECHO);
    expect(torre(3, 'n-log-n')).toBeCloseTo(7.3, 1);
    expect(torre(4, 'n-cuadrado') - plazo('segundo')).toBeCloseTo(3);
    expect(torre(5, 'log-n') - torre(0, 'log-n')).toBeLessThan(1);
  });

  it('con la máquina rápida, 60 datos son lo que eran 50', () => {
    const { n, velocidad } = estadoDelPaso('una-maquina-mil-veces-mejor', 3);
    expect([n, velocidad]).toEqual([60, 1000]);
    expect(altura('dos-elevado-a-n', n) - plazo('dia', velocidad)).toBeCloseTo(
      altura('dos-elevado-a-n', 50) - plazo('dia'),
      1,
    );
  });
});
