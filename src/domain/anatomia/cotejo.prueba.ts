import { describe, expect, it } from 'vitest';
import type { Pieza } from './anatomia.ts';
import { defectosDeDibujo, numerarPiezas } from './cotejo.ts';

const pieza = (id: string, padre: string | null = null): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
});

const declaradas = [pieza('nucleo'), pieza('frontal', 'nucleo'), pieza('ops', 'frontal'), pieza('l2')];

describe('lo declarado y lo dibujado', () => {
  it('coinciden pieza a pieza y contenedor a contenedor', () => {
    expect(
      defectosDeDibujo(declaradas, [
        { id: 'nucleo', dentroDe: null },
        { id: 'frontal', dentroDe: 'nucleo' },
        { id: 'ops', dentroDe: 'frontal' },
        { id: 'l2', dentroDe: null },
      ]),
    ).toEqual([]);
  });

  it('señala lo declarado sin dibujar y lo dibujado sin declarar', () => {
    expect(
      defectosDeDibujo(declaradas, [
        { id: 'nucleo', dentroDe: null },
        { id: 'frontal', dentroDe: 'nucleo' },
        { id: 'ops', dentroDe: 'frontal' },
        { id: 'l3', dentroDe: null },
      ]),
    ).toEqual(['«l2» está declarada pero no dibujada', '«l3» está dibujada pero no declarada']);
  });

  it('señala una pieza dibujada dentro de otra que no es su contenedor', () => {
    expect(
      defectosDeDibujo(declaradas, [
        { id: 'nucleo', dentroDe: null },
        { id: 'frontal', dentroDe: 'nucleo' },
        { id: 'ops', dentroDe: 'nucleo' },
        { id: 'l2', dentroDe: 'nucleo' },
      ]),
    ).toEqual([
      '«ops» está dibujada dentro de «nucleo», pero forma parte de «frontal»',
      '«l2» está dibujada dentro de «nucleo», pero no forma parte de nada',
    ]);
  });

  it('señala una pieza dibujada dos veces, salvo que se permita', () => {
    const dibujadas = [
      { id: 'nucleo', dentroDe: null },
      { id: 'frontal', dentroDe: 'nucleo' },
      { id: 'ops', dentroDe: 'frontal' },
      { id: 'ops', dentroDe: 'frontal' },
      { id: 'l2', dentroDe: null },
    ];
    expect(defectosDeDibujo(declaradas, dibujadas)).toEqual(['«ops» está dibujada 2 veces']);
    expect(defectosDeDibujo(declaradas, dibujadas, { repetidas: 'se-permiten' })).toEqual([]);
  });

  it('una pieza de primer nivel dibujada dentro de algo dice de qué', () => {
    expect(
      defectosDeDibujo(
        [pieza('a'), pieza('b', 'a')],
        [
          { id: 'a', dentroDe: 'b' },
          { id: 'b', dentroDe: null },
        ],
      ),
    ).toEqual([
      '«a» está dibujada dentro de «b», pero no forma parte de nada',
      '«b» está dibujada suelta, pero forma parte de «a»',
    ]);
  });
});

describe('números de la leyenda', () => {
  it('van seguidos, de arriba abajo y cada contenedor antes que sus partes', () => {
    const piezas = [
      pieza('l2'),
      pieza('ops', 'frontal'),
      pieza('nucleo'),
      pieza('frontal', 'nucleo'),
      pieza('pred', 'frontal'),
    ];
    expect([...numerarPiezas(piezas)]).toEqual([
      ['l2', 1],
      ['nucleo', 2],
      ['frontal', 3],
      ['ops', 4],
      ['pred', 5],
    ]);
  });

  it('una pieza cuyo contenedor no existe se numera al final, sin perderse', () => {
    expect([...numerarPiezas([pieza('a'), pieza('b', 'nadie')])]).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
  });

  it('las piezas que se contienen en círculo también reciben número, después de las huérfanas', () => {
    // Una anatomía así no pasa la comprobación, pero numerar no puede dejar a nadie sin número.
    expect([
      ...numerarPiezas([pieza('c1', 'c2'), pieza('c2', 'c1'), pieza('o', 'nadie'), pieza('r')]),
    ]).toEqual([
      ['r', 1],
      ['o', 2],
      ['c1', 3],
      ['c2', 4],
    ]);
  });
});
