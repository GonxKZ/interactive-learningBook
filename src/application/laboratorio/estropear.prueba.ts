import { describe, expect, it } from 'vitest';
import { congelar } from './datos.ts';
import { estropearEstado, vigilarLectura } from './estropear.ts';

const todos = <Estado>(estado: Estado, turno?: number): Estado[] => [...estropearEstado(estado, turno)];

describe('estropear un estado', () => {
  it('cambia una sola cosa cada vez y deja el original como estaba', () => {
    const original = congelar({ cuenta: 3, dentro: { lleno: true } });
    expect(todos(original)).toEqual([
      { cuenta: 4, dentro: { lleno: true } },
      { cuenta: 2, dentro: { lleno: true } },
      { cuenta: -4, dentro: { lleno: true } },
      { cuenta: 3, dentro: { lleno: false } },
    ]);
    expect(original).toEqual({ cuenta: 3, dentro: { lleno: true } });
  });

  it('pone en el sitio de un texto los demás textos del estado, y ninguno', () => {
    expect(todos({ a: 'M', b: 'S' })).toEqual([
      { a: 'S', b: 'S' },
      { a: '', b: 'S' },
      { a: 'M', b: 'M' },
      { a: 'M', b: '' },
    ]);
  });

  it('prueba con seis textos como mucho', () => {
    const letras = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const estropeados = todos({ letra: 'z', resto: letras }).map(({ letra }) => letra);
    expect(new Set(estropeados)).toEqual(new Set(['z', 'a', 'b', 'c', 'd', 'e', '']));
  });

  it('añade y quita elementos de una lista, y cambia los que tiene', () => {
    expect(todos({ cola: [1, 5] })).toEqual([
      { cola: [1, 5, 1] },
      { cola: [5] },
      { cola: [2, 5] },
      { cola: [0, 5] },
      { cola: [-2, 5] },
      { cola: [1, 6] },
      { cola: [1, 4] },
      { cola: [1, -6] },
    ]);
  });

  it('una lista vacía no tiene nada que estropear', () => {
    expect(todos({ cola: [], fijo: false })).toEqual([{ cola: [], fijo: true }]);
  });

  it('pone algo donde no había nada', () => {
    expect(todos({ dueño: null, otro: undefined })).toEqual([
      { dueño: 0, otro: undefined },
      { dueño: 1, otro: undefined },
      { dueño: null, otro: 0 },
      { dueño: null, otro: 1 },
    ]);
    expect(todos({ dueño: null, fase: 'fuera' })[2]).toEqual({ dueño: 'fuera', fase: 'fuera' });
  });

  it('cambia un entero grande', () => {
    expect(todos({ direccion: 7n })).toEqual([{ direccion: 8n }, { direccion: -8n }]);
  });

  it('cambia también un estado que es un solo número o una lista', () => {
    expect(todos(5)).toEqual([6, 4, -6]);
    expect(todos([true])).toEqual([[true, true], [], [false]]);
  });

  it('no toca lo que no es un dato plano', () => {
    expect(todos({ cola: new Map([[1, 2]]) })).toEqual([]);
  });

  it('en un estado grande elige cuarenta sitios repartidos, distintos en cada turno', () => {
    const grande = { bits: Array.from({ length: 399 }, () => false) };
    const cambiados = (turno: number): number[] =>
      todos(grande, turno)
        .map(({ bits }) => bits.indexOf(true))
        .filter((lugar) => lugar !== -1);
    // El sitio 0 es la propia lista, así que el bit 9 es el sitio 10.
    expect(cambiados(0)).toHaveLength(39);
    expect(cambiados(0).slice(0, 3)).toEqual([9, 19, 29]);
    expect(cambiados(1)).toHaveLength(40);
    expect(cambiados(1).slice(0, 3)).toEqual([0, 10, 20]);
    expect(cambiados(11)).toEqual(cambiados(1));
    expect(cambiados(0).at(-1)).toBe(389);
  });
});

describe('saber si alguien lee un dato', () => {
  it.each<[string, (lista: readonly number[]) => unknown]>([
    ['leer un elemento', (lista) => lista[0]],
    ['mirar cuántos hay', (lista) => lista.length],
    ['preguntar si tiene algo', (lista) => 0 in lista],
    ['pedir sus claves', (lista) => Object.keys(lista)],
    ['recorrerla', (lista) => [...lista]],
  ])('%s cuenta como leer', (_, leer) => {
    const { valor, leido } = vigilarLectura([7, 8]);
    expect(leido()).toBe(false);
    expect(leer(valor)).toEqual(leer([7, 8]));
    expect(leido()).toBe(true);
  });

  it('recibirlo sin mirarlo no cuenta como leer', () => {
    const { valor, leido } = vigilarLectura([7]);
    expect(typeof valor).toBe('object');
    expect(leido()).toBe(false);
  });
});
