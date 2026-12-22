import { describe, expect, it } from 'vitest';
import { aplicar, empezar } from './maquina.ts';
import type { Accion, Configuracion } from './maquina.ts';
import { examinar, piezas } from './piezas.ts';

const configuracion: Configuracion = {
  arrays: [
    { nombre: 'a', tipo: 'int', base: 0, valores: ['10', '11'] },
    { nombre: 'b', tipo: 'int', base: 8, valores: ['20', '21'] },
    { nombre: 'letras', tipo: 'char', base: 24, valores: ["'h'", "'o'"] },
  ],
  punteros: [
    { nombre: 'p', sobre: 'a', indice: 1 },
    { nombre: 'q', sobre: 'b', indice: 0 },
  ],
  guion: [],
};
const inicial = empezar(configuracion);
const tras = (...acciones: readonly Accion[]) =>
  acciones.reduce((estado, accion) => aplicar(estado, accion).estado, inicial);

describe('las piezas', () => {
  it('son los arrays, los punteros y el programa', () => {
    expect(piezas(inicial)).toEqual([
      'array-a',
      'array-b',
      'array-letras',
      'puntero-p',
      'puntero-q',
      'programa',
    ]);
  });

  it('un array se compone de sus elementos y de la posición que los sigue', () => {
    expect(examinar(inicial, 'array-a')).toMatchObject({
      padre: null,
      nombre: 'El array `a`',
      valor: '2 elementos, 8 bytes',
      partes: ['array-a/elemento-0', 'array-a/elemento-1', 'array-a/final'],
    });
    expect(examinar(inicial, 'array-a')?.explicacion).toBe(
      '`int a[2]` ocupa del byte 0 al 7. Son sus elementos, uno detrás de otro, y en la memoria no hay nada más que le pertenezca.',
    );
  });

  it('un elemento dice lo que guarda y dónde', () => {
    expect(examinar(inicial, 'array-b/elemento-1')).toMatchObject({
      padre: 'array-b',
      nombre: '`b[1]`',
      valor: '21',
      explicacion: 'Ocupa 4 bytes, del 12 al 15. También se puede escribir `*(b + 1)`.',
    });
    expect(examinar(inicial, 'array-letras/elemento-1')?.explicacion).toBe(
      'Ocupa el byte 25. También se puede escribir `*(letras + 1)`.',
    );
  });

  it('el final dice si allí empieza otro array', () => {
    expect(examinar(inicial, 'array-a/final')).toMatchObject({
      padre: 'array-a',
      nombre: 'Uno más allá del final de `a`',
      termino: 'uno-mas-alla-del-final',
      valor: 'byte 8',
      explicacion:
        'Un puntero de `a` puede estar aquí y compararse con los demás, pero no leer. En este mismo byte empieza `b`, y eso no cambia nada.',
      relaciones: [{ tipo: 'equivale', matiz: 'mismo-byte', hacia: 'array-b/elemento-0' }],
    });
    expect(examinar(inicial, 'array-b/final')).toMatchObject({
      valor: 'byte 16',
      explicacion:
        'Un puntero de `b` puede estar aquí y compararse con los demás, pero no leer, porque aquí ya no hay ningún elemento suyo.',
      relaciones: [],
    });
  });

  it('un puntero dice su dirección, su tipo y a qué apunta', () => {
    expect(examinar(inicial, 'puntero-p')).toMatchObject({
      padre: null,
      nombre: 'El puntero `p`',
      valor: 'byte 4',
      explicacion: 'Es un `int *` y guarda la dirección de `a[1]`. Al sumarle 1 avanza 4 bytes.',
      relaciones: [{ tipo: 'apunta', hacia: 'array-a/elemento-1' }],
    });
    const alFinal = tras({ tipo: 'mover', puntero: 'p', cuanto: 1 });
    expect(examinar(alFinal, 'puntero-p')).toMatchObject({
      valor: 'byte 8',
      explicacion:
        'Es un `int *` y guarda la dirección que sigue al último elemento de `a`. Puede volver atrás, pero no leer ni avanzar más.',
      relaciones: [{ tipo: 'apunta', hacia: 'array-a/final' }],
    });
    expect(
      examinar(
        empezar({ ...configuracion, punteros: [{ nombre: 'c', sobre: 'letras', indice: 0 }] }),
        'puntero-c',
      )?.explicacion,
    ).toBe('Es un `char *` y guarda la dirección de `letras[0]`. Al sumarle 1 avanza 1 byte.');
  });

  it('el programa enseña la última cuenta o por qué se ha parado', () => {
    expect(examinar(inicial, 'programa')).toMatchObject({
      nombre: 'El programa',
      valor: 'Todavía no ha calculado nada',
    });
    expect(examinar(tras({ tipo: 'leer', puntero: 'p' }), 'programa')).toMatchObject({ valor: '`*p` da 11' });
    const parado = tras({ tipo: 'leer', puntero: 'p' }, { tipo: 'mover', puntero: 'p', cuanto: 5 });
    expect(examinar(parado, 'programa')).toMatchObject({
      valor: 'Detenido en `p += 5`',
      termino: 'comportamiento-indefinido',
      explicacion:
        'C no define esta operación. Un compilador puede suponer que nunca ocurre, así que lo que haría un programa real a partir de aquí no se puede deducir del código.',
    });
  });

  it.each([
    'nada',
    'array-z',
    'array-a/elemento-2',
    'array-a/otra',
    'array-a/elemento-x',
    'puntero-z',
    'array-a/final/x',
  ])('«%s» no existe', (id) => {
    expect(examinar(inicial, id)).toBeNull();
  });
});
