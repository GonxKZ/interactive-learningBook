import { describe, expect, it } from 'vitest';
import type { Maquina, Orden } from './maquina.ts';
import { cincoEstados, ceroUno, cuatroEstados, idaYVuelta, sumarUno } from './catalogo.ts';
import { darPaso, defectosDeTabla, ejecutar, empezar, escribirCinta, mirar } from './maquina.ts';

const orden = (estado: string, lee: string, escribe: string, mueve: 1 | -1, sigue: string): Orden => ({
  estado,
  lee,
  escribe,
  mueve,
  sigue,
});

describe('un paso', () => {
  it('escribe, se mueve y cambia de estado', () => {
    const { estado, cabeza, paso, cinta } = darPaso(empezar(ceroUno));
    expect({ estado, cabeza, paso }).toEqual({ estado: 'c', cabeza: 1, paso: 1 });
    expect(mirar(cinta, 0)).toBe('0');
    expect(mirar(cinta, 1)).toBe(' ');
  });

  it('dice qué fila de la tabla ha seguido', () => {
    expect(empezar(ceroUno).ultima).toBeNull();
    expect(darPaso(empezar(ceroUno)).ultima).toBe(0);
  });

  it('puede salir por la izquierda de lo escrito', () => {
    const una = darPaso(empezar({ tabla: [orden('a', ' ', '1', -1, 'a')], entrada: '', inicio: 'a' }));
    const dos = darPaso(una);
    expect(dos.cabeza).toBe(-2);
    expect(mirar(dos.cinta, -1)).toBe('1');
  });

  it('sin una fila para lo que lee, se para donde está', () => {
    const maquina: Maquina = { tabla: [orden('a', '1', '0', 1, 'a')], entrada: '', inicio: 'a' };
    const parada = darPaso(empezar(maquina));
    expect(parada).toMatchObject({ paso: 0, fin: { tipo: 'se-para', porque: 'sin-fila' } });
    expect(darPaso(parada)).toBe(parada);
  });
});

describe('las máquinas del capítulo', () => {
  it('la de Turing deja 0 _ 1 _ 0 _ 1 _ en ocho pasos y no se para', () => {
    const ejecucion = ejecutar(ceroUno, 8);
    expect(escribirCinta(ejecucion.cinta, 0, 8)).toBe('0 1 0 1 ');
    expect(ejecucion).toMatchObject({ paso: 8, estado: 'b', fin: null });
  });

  it.each([
    ['1299', '1300', 3],
    ['7', '8', 1],
    ['999', '1000', 4],
    ['0', '1', 1],
  ])('sumar uno a %s da %s en %d pasos', (entrada, salida, pasos) => {
    const ejecucion = ejecutar(sumarUno(entrada), 100);
    expect(escribirCinta(ejecucion.cinta).trim()).toBe(salida);
    expect(ejecucion).toMatchObject({ paso: pasos, fin: { tipo: 'se-para', porque: 'orden' } });
  });

  it('ir y volver se descubre en el paso 3, igual que en el programa en C', () => {
    expect(ejecutar(idaYVuelta, 1000)).toMatchObject({
      paso: 3,
      fin: { tipo: 'se-repite', desde: 1, hasta: 3 },
    });
  });

  it('la de cuatro estados se para en 107 pasos y deja trece unos', () => {
    const { paso, cinta, fin } = ejecutar(cuatroEstados, 1000);
    expect(paso).toBe(107);
    expect(fin).toEqual({ tipo: 'se-para', porque: 'orden' });
    expect(escribirCinta(cinta).replaceAll(' ', '')).toHaveLength(13);
  });

  it('de la de cinco, con mil pasos no se sabe nada', () => {
    expect(ejecutar(cincoEstados, 1000)).toMatchObject({ paso: 1000, fin: null });
  });
});

describe('lo que puede estar mal en una tabla que escribe el lector', () => {
  it('las del capítulo están bien', () => {
    for (const { tabla } of [ceroUno, idaYVuelta, cuatroEstados, cincoEstados, sumarUno('1')]) {
      expect(defectosDeTabla(tabla)).toEqual([]);
    }
  });

  it('dos filas para el mismo caso', () => {
    expect(defectosDeTabla([orden('a', '0', '1', 1, 'a'), orden('a', '0', '0', 1, 'a')])).toEqual([
      'Las filas 1 y 2 dicen cosas distintas para el mismo caso, el estado «a» leyendo un 0.',
    ]);
  });

  it('pasar a un estado que no tiene filas', () => {
    expect(defectosDeTabla([orden('a', ' ', '1', 1, 'z')])).toEqual([
      'La fila 1 pasa al estado «z», que no tiene ninguna fila.',
    ]);
  });

  it('una tabla vacía', () => {
    expect(defectosDeTabla([])).toEqual(['La tabla no tiene ninguna fila.']);
  });
});
