import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeCuenta } from '#aplicacion/laboratorio/_pruebas/cuenta.ts';
import { crearReproductor, duracion } from '#aplicacion/laboratorio/reproductor.ts';
import { huellasDe, numerosDe, reglaDe } from './huellas.ts';

describe('los números impresos en la regla', () => {
  it('van de uno en uno si caben', () => {
    expect(numerosDe(4)).toEqual([0, 1, 2, 3, 4]);
    expect(numerosDe(0)).toEqual([0]);
  });

  it('se espacian de forma que se puedan leer, y siempre están el primero y el último', () => {
    expect(numerosDe(24)).toEqual([0, 5, 10, 15, 20, 24]);
    expect(numerosDe(15)).toEqual([0, 2, 4, 6, 8, 10, 12, 15]);
    expect(numerosDe(200)).toEqual([0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200]);
  });

  test.prop([fc.integer({ min: 1, max: 5000 })])('no son más de doce ni se pisan', (total) => {
    const numeros = numerosDe(total);
    expect(numeros[0]).toBe(0);
    expect(numeros.at(-1)).toBe(total);
    expect(numeros.length).toBeLessThanOrEqual(12);
    const huecos = numeros.slice(1).map((numero, lugar) => numero - (numeros[lugar] ?? 0));
    expect(Math.min(...huecos)).toBeGreaterThanOrEqual(total / 24);
  });
});

describe('la regla según el sitio que tiene', () => {
  it('lleva menos números cuanto más corta, y siempre el primero y el último', () => {
    const enLa = (regla: string) =>
      reglaDe(24)
        .filter(({ reglas }) => reglas.includes(regla))
        .map(({ numero }) => numero);
    expect(enLa('larga')).toEqual([0, 5, 10, 15, 20, 24]);
    expect(enLa('media')).toEqual([0, 5, 10, 15, 20, 24]);
    expect(enLa('corta')).toEqual([0, 24]);
    expect(reglaDe(10).filter(({ reglas }) => reglas.includes('corta'))).toEqual([
      { numero: 0, reglas: ['larga', 'media', 'corta'] },
      { numero: 5, reglas: ['larga', 'corta'] },
      { numero: 10, reglas: ['larga', 'media', 'corta'] },
    ]);
  });
});

describe('las huellas de la historia en la tira', () => {
  const reproductor = crearReproductor(mesaDeCuenta);
  const inicio = reproductor.abrir('dos-hilos');

  it('hay una por paso, con lo que lleva la partida sin contar', () => {
    const huellas = huellasDe(inicio, null);
    expect(huellas.map(({ marca }) => marca)).toEqual(
      Array.from({ length: duracion(inicio) }, (_, lugar) => lugar + 1),
    );
    expect(huellas.every(({ propia, suya }) => !propia && !suya)).toBe(true);
    expect(huellas.every(({ pistas }) => pistas.length === 1 && pistas[0] === 0)).toBe(true);
  });

  it('señala las que decidió el lector', () => {
    // La última: la primera es la que iba a ocurrir de todos modos, y eso no es decidir.
    const accion = mesaDeCuenta.motor.alternativas?.(inicio.pistas[0]?.partida ?? fallar()).at(-1);
    if (accion === undefined) throw new Error('La mesa de prueba ya no da a elegir');
    const decidida = reproductor.ordenar(inicio, { tipo: 'actuar', pista: 0, accion });
    expect(huellasDe(decidida, null).map(({ propia }) => propia)).toEqual([
      true,
      ...Array.from({ length: duracion(decidida) - 1 }, () => false),
    ]);
  });

  it('señala las que cambiaron la pieza que se está mirando', () => {
    const huellas = huellasDe(inicio, { pista: 0, pasos: [2, 3] });
    expect(huellas.filter(({ suya }) => suya).map(({ marca }) => marca)).toEqual([2, 3]);
    expect(huellasDe(inicio, { pista: 1, pasos: [2] }).some(({ suya }) => suya)).toBe(false);
  });
});

function fallar(): never {
  throw new Error('Falta la historia');
}
