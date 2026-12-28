import { describe, expect, it } from 'vitest';
import type { Pedida } from '#dominio/instrumentos/ins-planificabilidad/cuentas.ts';
import { iniciar } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import { DEDO } from '../linea-de-tiempo/tiempo.ts';
import { escalaDe, hastaDonde, largoDeLaRegla, saltosDe } from './geometria.ts';

const una = (nombre: string, computo: number, periodo: number): Pedida => ({ nombre, computo, periodo });
const con = (regla: Configuracion['regla'], ...tareas: readonly Pedida[]): Configuracion => ({
  regla,
  tareas,
});

describe('la cuenta de la respuesta', () => {
  it('salta de cada vuelta a la siguiente', () => {
    expect(saltosDe([20, 30, 36, 40])).toEqual([
      { desde: 0, hasta: 20 },
      { desde: 20, hasta: 30 },
      { desde: 30, hasta: 36 },
      { desde: 36, hasta: 40 },
    ]);
  });
});

describe('hasta dónde llega el papel', () => {
  it('hasta el último plazo que hay a la vista', () => {
    const inicio = iniciar(con('rm', una('A', 2, 5), una('B', 4, 7)));
    expect(hastaDonde(inicio, 0)).toBe(7);
    expect(hastaDonde(inicio, 40)).toBe(40);
    expect(hastaDonde({ ...inicio, ahora: 90 }, 40)).toBe(90);
  });

  it('la regla llega al cien por cien, o hasta lo que pidan', () => {
    expect([0.4, 1, 1.17].map(largoDeLaRegla)).toEqual([1, 1, 1.17]);
  });
});

describe('la escala', () => {
  it('deja sitio para que el trabajo más corto se toque', () => {
    const { minima } = escalaDe([con('rm', una('motor', 1, 5), una('sensor', 2, 7))], 20);
    expect(minima * 5).toBeGreaterThanOrEqual(DEDO);
  });

  it('es la misma para las dos historias que se comparan', () => {
    const [rm, edf] = [con('rm', una('A', 2, 5), una('B', 4, 7)), con('edf', una('A', 2, 5), una('B', 4, 7))];
    expect(escalaDe([rm, edf], 40)).toEqual(escalaDe([edf, rm], 40));
    expect(escalaDe([rm, edf], 40).ventana).toBeGreaterThanOrEqual(35);
  });

  it('no la fuerza un trabajo que todavía no ha llegado', () => {
    // Con el eje hasta 7, el segundo trabajo de «B» empezaría justo en el borde.
    expect(escalaDe([con('rm', una('A', 2, 5), una('B', 4, 7))], 0).minima).toBeLessThan(DEDO / 2);
  });

  it('con una sola tarea no se queda sin acabar', () => {
    expect(escalaDe([con('edf', una('A', 1, 2))], 60).ventana).toBeGreaterThan(0);
  });
});
