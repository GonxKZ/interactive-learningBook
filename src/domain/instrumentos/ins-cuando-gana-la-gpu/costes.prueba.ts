import { describe, expect, it } from 'vitest';
import { corte, enLaCpu, enLaGpu, reparto, tarda } from './costes.ts';
import type { Trabajo } from './costes.ts';

const MUCHOS = 64e6;
const ms = (ns: number): number => ns / 1e6;
const con = (senos: number, resto: Partial<Trabajo> = {}): Trabajo => ({
  senos,
  hilos: 8,
  viajan: true,
  ...resto,
});

describe('los tiempos medidos en el capítulo', () => {
  it.each([
    { senos: 1, kernel: 2.3, conCopias: 47.5 },
    { senos: 10, kernel: 11.7, conCopias: 56.8 },
    { senos: 100, kernel: 119.3, conCopias: 164.3 },
  ])('la GPU, con $senos senos por número, se queda a menos del 3 %', ({ senos, kernel, conCopias }) => {
    expect(ms(tarda(enLaGpu(con(senos, { viajan: false })), MUCHOS)) / kernel).toBeCloseTo(1, 1);
    expect(Math.abs(ms(tarda(enLaGpu(con(senos)), MUCHOS)) / conCopias - 1)).toBeLessThan(0.03);
  });

  it('la CPU tarda 63 ms con un hilo y 16 con ocho', () => {
    expect(ms(tarda(enLaCpu(con(1, { hilos: 1 })), MUCHOS))).toBeCloseTo(63, 6);
    expect(ms(tarda(enLaCpu(con(1)), MUCHOS))).toBeCloseTo(16, 6);
  });

  it('con diez y con cien senos, repartidos entre ocho hilos, salen los 80 y los 800 del texto', () => {
    expect(ms(tarda(enLaCpu(con(10)), MUCHOS))).toBeCloseTo(78.75, 6);
    expect(ms(tarda(enLaCpu(con(100)), MUCHOS))).toBeCloseTo(787.5, 6);
  });
});

it('lo que se reparte es todo lo que tarda la GPU', () => {
  for (const viajan of [true, false])
    for (const numeros of [1, 1000, MUCHOS]) {
      const { llegar, viajar, calcular } = reparto(con(10, { viajan }), numeros);
      expect(llegar + viajar + calcular).toBeCloseTo(tarda(enLaGpu(con(10, { viajan })), numeros), 3);
      expect(viajar > 0).toBe(viajan);
      expect(calcular).toBeGreaterThan(0);
    }
});

describe('desde cuántos números gana la GPU', () => {
  it('con un seno y los viajes, nunca', () => {
    expect(corte(con(1))).toBeNull();
  });

  it('con diez, desde unos ochenta mil', () => {
    expect(corte(con(10))).toBeGreaterThan(70_000);
    expect(corte(con(10))).toBeLessThan(85_000);
  });

  it('si los números ya están allí, sale la cuenta del ejercicio', () => {
    expect(corte(con(1, { viajan: false }))).toBeCloseTo(25_700, -2);
    expect(corte(con(1, { viajan: false, hilos: 1 }))).toBeCloseTo(5800, -2);
  });

  it('en el corte las dos tardan lo mismo, y después gana la GPU', () => {
    for (const senos of [7, 10, 100]) {
      const donde = corte(con(senos)) ?? 0;
      const [cpu, gpu] = [enLaCpu(con(senos)), enLaGpu(con(senos))];
      expect(tarda(cpu, donde)).toBeCloseTo(tarda(gpu, donde), 3);
      expect(tarda(gpu, 2 * donde)).toBeLessThan(tarda(cpu, 2 * donde));
    }
  });
});
