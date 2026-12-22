import { describe, expect, it } from 'vitest';
import { cota, hiperperiodo, tiempoDeRespuesta, utilizacion, type Pedida } from './cuentas.ts';

const motor: Pedida = { nombre: 'motor', computo: 1, periodo: 5 };
const sensor: Pedida = { nombre: 'sensor', computo: 2, periodo: 7 };
const pantalla: Pedida = { nombre: 'pantalla', computo: 20, periodo: 40 };
const radio: Pedida = { nombre: 'radio', computo: 1, periodo: 100 };

describe('la utilización', () => {
  it('suma lo que pide cada tarea por unidad de tiempo', () => {
    expect(utilizacion([motor, sensor, pantalla])).toBeCloseTo(0.9857, 4);
    expect(utilizacion([])).toBe(0);
  });
});

describe('la cota de Liu y Layland', () => {
  it.each([
    [1, 1],
    [2, 0.8284],
    [3, 0.7798],
    [1000, 0.6934],
  ])('con %i tareas es %d', (cuantas, esperada) => {
    expect(cota(cuantas)).toBeCloseTo(esperada, 4);
  });

  it('sin tareas no hay nada que acotar', () => {
    expect(cota(0)).toBe(1);
  });
});

describe('el tiempo de respuesta', () => {
  it('da los mismos pasos que ejemplos/tiempo-real/respuesta', () => {
    const aparato = [motor, sensor, pantalla, radio];
    expect(aparato.map((_, i) => tiempoDeRespuesta(aparato, i))).toEqual([
      { pasos: [1], cabe: true },
      { pasos: [2, 3], cabe: true },
      { pasos: [20, 30, 36, 40], cabe: true },
      { pasos: [1, 24, 34, 38, 41, 62, 72, 78, 81, 102], cabe: false },
    ]);
  });

  it('no depende del orden en que se den las tareas', () => {
    expect(tiempoDeRespuesta([pantalla, sensor, motor], 0)).toEqual({ pasos: [20, 30, 36, 40], cabe: true });
  });

  it('entre dos del mismo periodo, la primera va antes', () => {
    const iguales = [motor, { ...motor, nombre: 'otro' }];
    expect(iguales.map((_, i) => tiempoDeRespuesta(iguales, i).pasos)).toEqual([[1], [1, 2]]);
  });

  it('una tarea que no existe no tiene cuenta', () => {
    expect(tiempoDeRespuesta([motor], 3)).toEqual({ pasos: [], cabe: true });
  });
});

describe('el hiperperiodo', () => {
  it('es cuando todas vuelven a coincidir', () => {
    expect(hiperperiodo([motor, sensor])).toBe(35);
    expect(hiperperiodo([motor, sensor, pantalla])).toBe(280);
    expect(hiperperiodo([])).toBe(1);
  });
});
