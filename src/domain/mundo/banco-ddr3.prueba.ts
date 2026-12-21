import { describe, expect, it } from 'vitest';
import { estadoDelBanco, programar, TIEMPOS } from './banco-ddr3.ts';

const tramos = programar([{ orden: 'activar', fila: 7 }, { orden: 'leer', columna: 0 }, { orden: 'cerrar' }]);
const en = (ns: number) => estadoDelBanco(tramos, ns);

describe('estadoDelBanco', () => {
  it('abre la fila que se le pide y la deja abierta hasta que se manda cerrar', () => {
    expect(en(3)).toMatchObject({ fase: 'comparte', fila: 7, palabra: 1 });
    expect(en(20).fila).toBe(7);
    expect(en(TIEMPOS.tRAS + TIEMPOS.tRP + 1)).toMatchObject({ fase: 'en reposo', fila: null, palabra: 0 });
  });

  it('pierde la carga al leerla y la devuelve al amplificar', () => {
    expect(en(0).carga).toBe(1);
    expect(en(4).carga).toBeLessThan(0.65);
    expect(en(4).desvio).toBeLessThan(0.1);
    // Kim 2012, figura 4: al vencer tRCD la línea está al 90 % y al vencer tRAS la celda vuelve a estar llena.
    expect(en(TIEMPOS.tRCD).desvio).toBeCloseTo(0.4, 6);
    expect(en(TIEMPOS.tRAS - 0.01).carga).toBeGreaterThan(0.99);
  });

  it('tiene el primer dato en los contactos a los 27,5 ns y el último a los 32,5', () => {
    expect(en(27.4).dato).toBeNull();
    expect(en(27.6).dato).toBe(0);
    expect(en(32.4).dato).toBe(7);
  });
});
