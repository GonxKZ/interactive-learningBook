import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { historiasDe } from '../recorrido.ts';
import { buscarDefectosAlAzar, comoLasDelAzar, explicar } from './arnes.ts';
import { mesaDeCuenta, motorDeCuenta } from './cuenta.ts';
import type { MesaDeCuenta } from './cuenta.ts';
import { DEFECTUOSAS } from './defectuosos.ts';

const fragil: MesaDeCuenta = {
  ...mesaDeCuenta,
  motor: {
    ...motorDeCuenta,
    reducir: (estado, accion) => {
      if (accion.hilo < 1) throw new Error('no hay hilo 0');
      return motorDeCuenta.reducir(estado, accion);
    },
  },
};

describe('el arnés al azar', () => {
  it('no encuentra nada en una mesa bien hecha', () => {
    const acciones = fc.record({ hilo: fc.integer({ min: -2, max: 5 }) });
    expect(buscarDefectosAlAzar(mesaDeCuenta, { acciones, semilla: 1 })).toEqual([]);
  });

  it('encuentra la acción del lector que rompe el motor, y la historia más corta que lo hace', () => {
    const acciones = fc.record({ hilo: fc.integer({ min: 0, max: 2 }) });
    const defectos = buscarDefectosAlAzar(fragil, { acciones, semilla: 7 });
    expect(explicar(defectos)).toBe(
      '[totalidad] escena «dos-hilos», paso 1: reducir, con «El hilo 0 suma uno», lanza un error: no hay hilo 0',
    );
  });

  it('sin las acciones del lector no la encuentra', () => {
    expect(buscarDefectosAlAzar(fragil, { semilla: 7 })).toEqual([]);
  });

  it('llega hasta pasos lejanos de la partida, no solo a los primeros', () => {
    const tardia: MesaDeCuenta = {
      ...mesaDeCuenta,
      motor: {
        ...motorDeCuenta,
        invariantes: [{ nombre: 'la cuenta nunca llega a cinco', seCumple: ({ cuenta }) => cuenta < 5 }],
      },
    };
    const defectos = buscarDefectosAlAzar(tardia, { semilla: 5 });
    expect(defectos.map(({ regla }) => regla)).toEqual(['invariante']);
  });

  it.each(['determinismo', 'inmutabilidad', 'invariante', 'narracion'] as const)(
    'encuentra al azar un defecto de %s',
    (regla) => {
      const defectuosa = DEFECTUOSAS.find((una) => una.regla === regla);
      const defectos = defectuosa?.mesa.usar((mesa) => buscarDefectosAlAzar(mesa, { semilla: 3 })) ?? [];
      expect(defectos.map((defecto) => defecto.regla)).toContain(regla);
    },
  );
});

describe('las historias guardadas', () => {
  const decisiones = [{ tipo: 'piloto' }] as const;
  const lugares = mesaDeCuenta.escenarios.flatMap((escenario) =>
    historiasDe(escenario).map(({ lugar }) => lugar),
  );

  it('empiezan en la escena que nombra el mensaje del defecto', () => {
    const guardadas = lugares.map((en) => ({ en, decisiones }));
    expect(comoLasDelAzar(mesaDeCuenta, guardadas)).toEqual(lugares.map((_, escena) => [escena, decisiones]));
  });

  it('si la escena ya no está, lo dice en vez de empezar en otra', () => {
    expect(() => comoLasDelAzar(mesaDeCuenta, [{ en: 'escena «otra»', decisiones }])).toThrow(
      `no tiene escena «otra». Tiene: ${lugares.join('; ')}`,
    );
  });
});
