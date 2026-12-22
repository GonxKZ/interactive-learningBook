import { describe, expect, it } from 'vitest';
import { aplicar, empezar } from './maquina.ts';
import type { Accion, Configuracion } from './maquina.ts';
import { describir, narrar } from './textos.ts';

const configuracion: Configuracion = {
  arrays: [
    { nombre: 'a', tipo: 'int', base: 0, valores: ['10', '11', '12'] },
    { nombre: 'b', tipo: 'int', base: 12, valores: ['20', '21'] },
    { nombre: 'c', tipo: 'char', base: 24, valores: ["'h'", "'o'", "'l'"] },
  ],
  punteros: [
    { nombre: 'p', sobre: 'a', indice: 1 },
    { nombre: 'q', sobre: 'b', indice: 0 },
    { nombre: 'r', sobre: 'c', indice: 1 },
    { nombre: 'fin', sobre: 'a', indice: 3 },
  ],
  guion: [],
};

function contar(...acciones: readonly Accion[]): readonly string[] {
  let estado = empezar(configuracion);
  let textos: readonly string[] = [];
  for (const accion of acciones) {
    const paso = aplicar(estado, accion);
    estado = paso.estado;
    textos = paso.sucesos.map((suceso) => narrar(suceso).texto);
  }
  return textos;
}
const mover = (puntero: string, cuanto: number): Accion => ({ tipo: 'mover', puntero, cuanto });

describe('narrar', () => {
  it.each<[string, readonly Accion[], string]>([
    ['avanzar uno', [mover('p', 1)], '`p` avanza un elemento, que son 4 bytes, y queda en `a[2]`.'],
    [
      'avanzar en bytes de uno en uno',
      [mover('r', 1)],
      '`r` avanza un elemento, que es 1 byte, y queda en `c[2]`.',
    ],
    [
      'avanzar varios',
      [mover('q', 2), mover('q', -2)],
      '`q` retrocede 2 elementos, que son 8 bytes, y queda en `b[0]`.',
    ],
    [
      'llegar al final',
      [mover('p', 2)],
      '`p` avanza 2 elementos, que son 8 bytes, y queda una posición más allá del último elemento de `a`. Ahí se puede estar, pero no leer.',
    ],
    ['no moverse', [mover('p', 0)], '`p` se queda en `a[1]`, porque sumar 0 no lo mueve.'],
    ['leer', [{ tipo: 'leer', puntero: 'p' }], '`*p` lee `a[1]`, que vale `11`.'],
    [
      'comparar iguales del mismo array',
      [mover('p', 2), { tipo: 'comparar', izquierdo: 'p', operador: '==', derecho: 'fin' }],
      '`p == fin` da 1, porque los dos están en la misma dirección.',
    ],
    [
      'comparar distintos',
      [{ tipo: 'comparar', izquierdo: 'p', operador: '==', derecho: 'q' }],
      '`p == q` da 0, porque están en direcciones distintas.',
    ],
    [
      'comparar con el vecino',
      [{ tipo: 'comparar', izquierdo: 'fin', operador: '==', derecho: 'q' }],
      '`fin == q` da 1, porque las dos direcciones coinciden, aunque cada puntero sea de un array distinto.',
    ],
    [
      'ordenar',
      [{ tipo: 'comparar', izquierdo: 'p', operador: '<', derecho: 'fin' }],
      '`p < fin` da 1. Los dos son de `a`, así que el orden es el de sus elementos.',
    ],
    [
      'restar',
      [{ tipo: 'restar', izquierdo: 'fin', derecho: 'p' }],
      '`fin - p` da 2. Hay 8 bytes de uno a otro, y cada elemento mide 4.',
    ],
    [
      'restar lo mismo',
      [{ tipo: 'restar', izquierdo: 'p', derecho: 'p' }],
      '`p - p` da 0, porque están en el mismo elemento.',
    ],
    [
      'calcular fuera',
      [mover('p', 3)],
      '`p += 3` se sale de su array. Calcularlo ya es comportamiento indefinido, aunque nadie lea lo que hay allí. El programa se detiene.',
    ],
    [
      'leer el final',
      [{ tipo: 'leer', puntero: 'fin' }],
      '`*fin` lee una posición más allá del último elemento, y ahí no hay nada que sea de su array. Es comportamiento indefinido y el programa se detiene.',
    ],
    [
      'ordenar dos arrays',
      [{ tipo: 'comparar', izquierdo: 'p', operador: '<', derecho: 'q' }],
      '`p < q` pregunta cuál va antes de dos punteros de arrays distintos, y C no lo define. El programa se detiene.',
    ],
    [
      'restar dos arrays',
      [{ tipo: 'restar', izquierdo: 'q', derecho: 'p' }],
      '`q - p` resta dos punteros de arrays distintos, y C no define cuántos elementos hay entre ellos. El programa se detiene.',
    ],
    [
      'seguir después',
      [mover('p', -2), mover('p', 1)],
      'El programa ya se ha detenido. Vuelve atrás para probar otra cosa.',
    ],
    ['puntero desconocido', [mover('z', 1)], 'Aquí no hay ningún puntero que se llame `z`.'],
    [
      'medio elemento',
      [mover('p', 0.5)],
      'A un puntero solo se le puede sumar un número entero de elementos.',
    ],
    [
      'tipos distintos',
      [{ tipo: 'restar', izquierdo: 'p', derecho: 'r' }],
      '`p` y `r` apuntan a tipos distintos, y el compilador no deja mezclarlos en una cuenta.',
    ],
  ])('%s', (_, acciones, esperado) => {
    expect(contar(...acciones)).toEqual([esperado]);
  });

  it('señala las piezas de las que habla', () => {
    const estado = empezar(configuracion);
    const piezasDe = (accion: Accion) =>
      aplicar(estado, accion).sucesos.flatMap((s) => narrar(s).piezas ?? []);
    expect(piezasDe(mover('p', 1))).toEqual(['puntero-p', 'programa']);
    expect(piezasDe({ tipo: 'leer', puntero: 'p' })).toEqual(['puntero-p', 'array-a/elemento-1', 'programa']);
    expect(piezasDe({ tipo: 'restar', izquierdo: 'fin', derecho: 'p' })).toEqual([
      'puntero-fin',
      'puntero-p',
      'programa',
    ]);
    expect(piezasDe({ tipo: 'comparar', izquierdo: 'p', operador: '==', derecho: 'q' })).toEqual([
      'puntero-p',
      'puntero-q',
      'programa',
    ]);
    expect(piezasDe(mover('p', 9))).toEqual(['puntero-p', 'programa']);
    expect(piezasDe(mover('z', 1))).toEqual([]);
  });
});

it('describir dice qué se va a hacer, sin decir cómo acaba', () => {
  expect(describir(mover('p', 1))).toBe('Avanza `p` un elemento');
  expect(describir(mover('p', 3))).toBe('Avanza `p` 3 elementos');
  expect(describir(mover('p', -1))).toBe('Retrocede `p` un elemento');
  expect(describir(mover('p', 0))).toBe('Suma 0 a `p`');
  expect(describir({ tipo: 'mover-todos', cuanto: 1 })).toBe('Avanza todos los punteros un elemento');
  expect(describir({ tipo: 'mover-todos', cuanto: -2 })).toBe('Retrocede todos los punteros 2 elementos');
  expect(describir({ tipo: 'mover-todos', cuanto: 0 })).toBe('Suma 0 a todos los punteros');
  expect(describir(mover('p', 0.5))).toBe('Suma a `p` algo que no es un entero');
  expect(describir({ tipo: 'mover-todos', cuanto: Infinity })).toBe(
    'Suma a todos los punteros algo que no es un entero',
  );
  expect(describir({ tipo: 'leer', puntero: 'p' })).toBe('Lee `*p`');
  expect(describir({ tipo: 'comparar', izquierdo: 'p', operador: '<', derecho: 'q' })).toBe(
    'Calcula `p < q`',
  );
  expect(describir({ tipo: 'restar', izquierdo: 'q', derecho: 'p' })).toBe('Calcula `q - p`');
});
