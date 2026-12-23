import { describe, expect, it } from 'vitest';
import { MEDIDOS } from './escenarios.ts';
import { ajuste, desvio, ley, partida, rinden } from './estado.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const BASE: Configuracion = { trabajo: 'fijo', sigma: 100, kappa: 0, hasta: 16, medidos: [] };

const textos = (estado: Estado, accion: Accion): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map((suceso) => motor.narrar(suceso).texto);

function hasta(hilos: number, cambios: Partial<Configuracion> = {}): Estado {
  let estado = partida({ ...BASE, ...cambios });
  while (estado.hilos < hilos) ({ estado } = motor.reducir(estado, { tipo: 'otro-hilo' }));
  return estado;
}

describe('las tres leyes', () => {
  it('con κ a cero es la de Amdahl', () => {
    for (const p of [1, 2, 8, 16]) expect(rinden(hasta(p))).toBeCloseTo(1 / (0.1 + 0.9 / p), 10);
  });

  it('con el trabajo que crece es la de Gustafson', () => {
    expect(rinden(hasta(8, { trabajo: 'crece' }))).toBeCloseTo(7.3, 10);
  });

  it('el máximo está donde dice Gunther, en la raíz de (1 − σ) / κ', () => {
    const coeficientes = { sigma: 50, kappa: 1 };
    const mejor = Array.from({ length: 60 }, (_, i) => i + 1).reduce((uno, otro) =>
      ley(coeficientes, otro) > ley(coeficientes, uno) ? otro : uno,
    );
    expect(mejor).toBe(Math.round(Math.sqrt(0.95 / 0.001)));
  });
});

describe('lo que se cuenta', () => {
  it('dice de qué se compone cada pedido y cuándo sobra un hilo', () => {
    expect(textos(hasta(5, { kappa: 40 }), { tipo: 'otro-hilo' })).toEqual([
      'Con 6 hilos, a cada pedido se le suman 0,5 de esperar turno y 1,2 de ponerse de acuerdo. Rinden como 2,22, menos que con uno menos.',
    ]);
    expect(textos(hasta(1, { sigma: 0 }), { tipo: 'otro-hilo' })).toEqual([
      'Con 2 hilos, cada pedido cuesta lo mismo que con uno solo. Rinden como 2.',
    ]);
    expect(textos(hasta(1, { trabajo: 'crece' }), { tipo: 'otro-hilo' })).toEqual([
      'Con 2 hilos, en el mismo tiempo se hace el trabajo de 1,9.',
    ]);
    expect(textos(hasta(16), { tipo: 'otro-hilo' })).toEqual(['Hasta aquí se cuenta, con 16 hilos.']);
  });

  it('las piezas dan las mismas cifras', () => {
    const estado = hasta(6, { kappa: 40, medidos: MEDIDOS });
    expect(motor.examinar(estado, 'turno')?.valor).toBe('0,5 por pedido');
    expect(motor.examinar(estado, 'acuerdo')?.valor).toBe('1,2 por pedido');
    expect(motor.examinar(estado, 'rinden')?.valor).toBe('rinden como 2,22');
    expect(motor.examinar(estado, 'mejor')?.valor).toBe('2,27, con 5 hilos');
    expect(motor.examinar(estado, 'medidas')?.cifras?.map(({ valor }) => valor)).toEqual(['2,37', '2,22']);
    expect(motor.examinar(hasta(5), 'medidas')).toBeNull();
  });
});

describe('el ajuste', () => {
  it('con las medidas de verdad, cualquier par de al lado se aparta más', () => {
    const elegido = { ...hasta(1, { medidos: MEDIDOS }), ...ajuste(MEDIDOS) };
    for (const [s, k] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-6, 1],
      [6, -1],
    ] as const)
      expect(desvio({ ...elegido, sigma: elegido.sigma + s, kappa: elegido.kappa + k })).toBeGreaterThan(
        desvio(elegido),
      );
  });

  it('recupera los coeficientes de una curva exacta', () => {
    const curva = Array.from({ length: 8 }, (_, i) => ley({ sigma: 60, kappa: 25 }, i + 1));
    expect(ajuste(curva)).toEqual({ sigma: 60, kappa: 25 });
  });

  it('mover un coeficiente cuenta a cuánto queda la curva, y al final de la escala lo dice', () => {
    const estado = hasta(1, { sigma: 0, medidos: MEDIDOS });
    expect(textos(estado, { tipo: 'mover', cual: 'kappa', en: 45 })[0]).toMatch(
      /^Ahora κ vale 0,045\. La curva se aparta de lo medido 0,\d+ por punto, de media\.$/u,
    );
    expect(textos(estado, { tipo: 'mover', cual: 'sigma', en: -10 })).toEqual([
      'La escala de σ se acaba ahí.',
    ]);
    expect(textos(estado, { tipo: 'ajustar' })[0]).toMatch(/^Los que menos se apartan son σ = /u);
    expect(textos(hasta(1), { tipo: 'ajustar' })).toEqual(['No hay medidas a las que ajustar la curva.']);
  });
});
