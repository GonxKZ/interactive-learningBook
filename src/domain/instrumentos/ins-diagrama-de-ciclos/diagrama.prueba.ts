import { describe, expect, it } from 'vitest';
import { dibujar, etapaEn } from './diagrama.ts';
import { leerInstruccion } from './programa.ts';
import type { Instruccion } from './programa.ts';

const programa = (...lineas: readonly string[]): readonly Instruccion[] =>
  lineas.flatMap((linea) => leerInstruccion(linea) ?? []);

const EN_CADENA = programa('lw t0, 0(a0)', 'add t1, t0, a1', 'sub t2, t1, a2', 'add t3, a3, a4');
const DOS_PAREJAS = programa(
  'lw t0, 0(a0)',
  'lw t1, 4(a0)',
  'add t2, t0, t1',
  'sw t2, 8(a0)',
  'lw t3, 12(a0)',
  'lw t4, 16(a0)',
  'sub t5, t3, t4',
  'sw t5, 20(a0)',
);

describe('el diagrama de un cauce de cinco etapas', () => {
  it('sin riesgos, cada instrucción va un ciclo por detrás de la anterior', () => {
    const { filas, ciclos, burbujas } = dibujar(programa('add t0, a0, a1', 'add t1, a2, a3'), true);
    expect(filas.map(({ tramos }) => tramos)).toEqual([
      { IF: [1, 1], ID: [2, 2], EX: [3, 3], MEM: [4, 4], WB: [5, 5] },
      { IF: [2, 2], ID: [3, 3], EX: [4, 4], MEM: [5, 5], WB: [6, 6] },
    ]);
    expect([ciclos, burbujas]).toEqual([6, 0]);
  });

  it('sin atajos, usar el resultado de la anterior cuesta dos ciclos de espera en ID', () => {
    const { filas, ciclos, burbujas } = dibujar(programa('add t0, a0, a1', 'sub t1, t0, a2'), false);
    expect(filas[1]?.tramos).toEqual({ IF: [2, 2], ID: [3, 5], EX: [6, 6], MEM: [7, 7], WB: [8, 8] });
    expect(filas[1]?.espera).toEqual({ a: 0, registro: 't0', ciclos: 2 });
    expect([ciclos, burbujas]).toEqual([8, 2]);
  });

  it('sin atajos, si hay una en medio se espera un ciclo, y con dos, ninguno', () => {
    const una = programa('add t0, a0, a1', 'add t5, a3, a4', 'sub t1, t0, a2');
    const dos = programa('add t0, a0, a1', 'add t5, a3, a4', 'add t6, a3, a4', 'sub t1, t0, a2');
    expect(dibujar(una, false).burbujas).toBe(1);
    expect(dibujar(dos, false).burbujas).toBe(0);
  });

  it('con atajos, una suma no hace esperar a quien la usa y una carga, un ciclo', () => {
    expect(dibujar(programa('add t0, a0, a1', 'sub t1, t0, a2'), true).burbujas).toBe(0);
    expect(dibujar(programa('lw t0, 0(a0)', 'sub t1, t0, a2'), true).burbujas).toBe(1);
  });

  it('los dos dibujos del primer ejercicio tardan 12 y 9 ciclos', () => {
    expect(dibujar(EN_CADENA, false).ciclos).toBe(12);
    expect(dibujar(EN_CADENA, true).ciclos).toBe(9);
    expect(dibujar(EN_CADENA, false).filas.map(({ tramos }) => tramos.IF)).toEqual([
      [1, 1],
      [2, 2],
      [3, 5],
      [6, 8],
    ]);
  });

  it('las dos parejas tardan 14 ciclos, y 12 con las cuatro cargas delante', () => {
    const [l0, l1, suma, s0, l2, l3, resta, s1] = DOS_PAREJAS;
    const ordenado = [l0, l1, l2, l3, suma, resta, s0, s1].flatMap((linea) => linea ?? []);
    expect(dibujar(DOS_PAREJAS, true).ciclos).toBe(14);
    expect(dibujar(ordenado, true).ciclos).toBe(12);
  });

  it('manda el último que escribió el registro', () => {
    const { filas } = dibujar(programa('lw t0, 0(a0)', 'add t0, a1, a2', 'sub t1, t0, a2'), true);
    expect(filas[2]?.espera).toBeNull();
    expect(filas[2]?.usa).toEqual([{ de: 1, registro: 't0', atajo: 'EX' }]);
  });

  it('dice de dónde sale cada operando que aún no estaba en el banco', () => {
    const lineas = programa('add t0, a0, a1', 'add t1, a0, a1', 'sub t2, t1, t0', 'sub t3, t0, t0');
    const { filas } = dibujar(lineas, true);
    expect(filas[2]?.usa).toEqual([
      { de: 1, registro: 't1', atajo: 'EX' },
      { de: 0, registro: 't0', atajo: 'MEM' },
    ]);
    expect(filas[3]?.usa).toEqual([{ de: 0, registro: 't0', atajo: null }]);
  });

  it('leer el registro cero no espera a nadie', () => {
    expect(dibujar(programa('lw zero, 0(a0)', 'add t0, zero, a1'), false).burbujas).toBe(0);
  });

  it('un programa vacío no tarda nada', () => {
    expect(dibujar([], true)).toEqual({ filas: [], ciclos: 0, burbujas: 0 });
  });

  it('sabe en qué etapa está una instrucción en un ciclo', () => {
    const [, segunda] = dibujar(programa('add t0, a0, a1', 'sub t1, t0, a2'), false).filas;
    if (segunda === undefined) throw new Error('falta la segunda fila');
    expect([1, 2, 3, 4, 5, 6, 8, 9].map((ciclo) => etapaEn(segunda, ciclo))).toEqual([
      null,
      'IF',
      'ID',
      'ID',
      'ID',
      'EX',
      'WB',
      null,
    ]);
  });
});
