import { describe, expect, test } from 'vitest';
import type { Montaje, Solido } from '../montaje/montaje.ts';
import { dibujadasEn, loQueSeEnciende } from './encender.ts';

/** Un chip con dos bancos. Uno tiene filas y precarga, y las filas, celdas. El controlador no es parte de nada. */
const PADRES = new Map([
  ['banco', 'chip'],
  ['otro-banco', 'chip'],
  ['precarga', 'banco'],
  ['fila', 'banco'],
  ['celda', 'fila'],
]);
const alHablarDe = (pieza: string, dibujadas: readonly string[], seVeEn?: string): readonly string[] =>
  loQueSeEnciende(pieza, { dibujadas: new Set(dibujadas), padres: PADRES, seVeEn });

describe('lo que se enciende al hablar de una pieza', () => {
  test('si está dibujada, ella sola, aunque lleve otras dentro o sea lo único que hay', () => {
    expect(alHablarDe('banco', ['chip', 'banco', 'fila', 'celda'])).toEqual(['banco']);
    expect(alHablarDe('chip', ['chip'])).toEqual(['chip']);
  });

  test('si solo agrupa a otras, todas las que tiene dentro, por hondas que estén', () => {
    expect(alHablarDe('banco', ['otro-banco', 'precarga', 'celda'])).toEqual(['precarga', 'celda']);
    expect(alHablarDe('fila', ['otro-banco', 'precarga', 'celda'])).toEqual(['celda']);
  });

  test('si no hay nada suyo, lo primero que la contiene y sí está', () => {
    expect(alHablarDe('celda', ['chip', 'banco'])).toEqual(['banco']);
    expect(alHablarDe('celda', ['chip', 'otro-banco'])).toEqual(['chip']);
    // El banco tampoco está, pero sí lo demás que tiene dentro.
    expect(alHablarDe('celda', ['chip', 'precarga'])).toEqual(['precarga']);
  });

  test('si su relato dice en cuál se ve, esa, salvo que ella esté dibujada', () => {
    expect(alHablarDe('controlador', ['chip', 'banco'], 'banco')).toEqual(['banco']);
    expect(alHablarDe('celda', ['chip', 'banco', 'otro-banco'], 'otro-banco')).toEqual(['otro-banco']);
    expect(alHablarDe('controlador', ['controlador', 'banco'], 'banco')).toEqual(['controlador']);
    expect(alHablarDe('fila', ['chip', 'celda'], 'chip')).toEqual(['celda']);
  });

  test('nada, si no se sabe dónde está o si serían todas', () => {
    expect(alHablarDe('controlador', ['chip', 'banco'])).toEqual([]);
    expect(alHablarDe('controlador', ['chip', 'banco'], 'canal')).toEqual([]);
    expect(alHablarDe('chip', ['banco', 'otro-banco'])).toEqual([]);
    expect(alHablarDe('celda', [])).toEqual([]);
  });
});

test('están dibujadas las piezas de todos los niveles, una vez cada una', () => {
  const caja = (id: string, pieza?: string): Solido => ({
    id,
    ...(pieza !== undefined && { pieza }),
    forma: 'caja',
    en: [0, 0, 0],
    mide: [1, 1, 1],
    material: 'laca',
  });
  const pose = { mira: [0, 0, 0], distancia: 10, grados: 0, altura: 40 } as const;
  const dentro: Montaje = { metros: 1, pose, solidos: [caja('c', 'fila')] };
  const montaje: Montaje = {
    metros: 1,
    pose,
    solidos: [caja('a', 'chip'), caja('b', 'chip'), caja('suelo')],
    dentro: { pieza: 'chip', en: [0, 0, 0], montaje: dentro },
  };
  expect([...dibujadasEn(montaje)]).toEqual(['chip', 'fila']);
});
