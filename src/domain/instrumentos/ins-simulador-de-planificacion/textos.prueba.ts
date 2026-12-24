import { describe, expect, it } from 'vitest';
import type { Eleccion, Politica } from './maquina.ts';
import { loQueMira, porQueEsSuyo, porQueFue } from './textos.ts';

const eleccion = (medidas: Readonly<Record<string, number>>, resto: Partial<Eleccion> = {}): Eleccion => ({
  cuando: 20,
  nivel: 2,
  candidatos: Object.entries(medidas).map(([nombre, medida]) => ({ nombre, medida })),
  ...resto,
});

describe('por qué le tocó a uno', () => {
  it.each<[Politica, Readonly<Record<string, number>>, string]>([
    ['fifo', { A: 0, B: 0 }, 'En el 20 esperaban A y B, en ese orden. Entró A, el primero.'],
    ['turnos', { A: 0, B: 0, C: 0 }, 'En el 20 la cola era A, B y C. Entró A, el primero.'],
    ['a-mano', { B: 0, A: 0 }, 'En el 20 podían correr B y A. Elegiste A.'],
    ['sjf', { B: 9, A: 4 }, 'En el 20 podían correr B (dura 9 ms) y A (4 ms). Entró A, el más corto.'],
    [
      'stcf',
      { A: 4, B: 9 },
      'En el 20 podían correr A (le quedan 4 ms) y B (9 ms). Entró A, al que menos le quedaba.',
    ],
    [
      'stcf',
      { A: 4, B: 9, C: 4 },
      'En el 20 podían correr A (le quedan 4 ms), B (9 ms) y C (4 ms). Entró A, que empataba con C y estaba antes en la cola.',
    ],
    [
      'pasos',
      { B: 200, A: 33.333 },
      'En el 20 podían correr B (va por 200) y A (33,3). Entró A, el que menos llevaba.',
    ],
    [
      'loteria',
      { A: 1, B: 30 },
      'En el 20 entraban en el sorteo A (1 billete) y B (30). Salió uno de los de A.',
    ],
    ['mlfq', { A: 2, B: 2 }, 'En el 20 la cola 2 era A y B. Entró A, el primero.'],
    [
      'mlfq',
      { B: 0, A: 2 },
      'En el 20 podían correr B (cola 0) y A (cola 2). Entró A, el primero de la cola más alta con alguien dentro.',
    ],
    ['fifo', { A: 0 }, 'En el 20 solo podía correr A.'],
  ])('%s', (politica, medidas, frase) => {
    expect(porQueFue(politica, 'A', eleccion(medidas))).toBe(frase);
  });

  it('si ya corría, entra otra vez', () => {
    expect(porQueFue('turnos', 'A', eleccion({ A: 0, B: 0 }), true)).toMatch(
      /Entró otra vez A, el primero\.$/u,
    );
    expect(porQueFue('loteria', 'A', eleccion({ A: 5, B: 5 }), true)).toMatch(
      /Salió otra vez uno de los de A\.$/u,
    );
  });

  it('las que solo miran el orden no dan ningún número', () => {
    expect((['fifo', 'turnos', 'a-mano'] as const).map((una) => loQueMira(una, 3))).toEqual(['', '', '']);
  });
});

describe('por qué es suyo un trozo entero', () => {
  const trozo = (...elecciones: readonly Eleccion[]) =>
    ({ clase: 'corre', quien: 'A', desde: 20, hasta: 90, elecciones }) as const;

  it('lo primero, por qué entró; después, la última vez que se volvió a mirar', () => {
    const [sola, otra, ultima] = [
      eleccion({ A: 0 }),
      eleccion({ A: 0, B: 0 }, { cuando: 30 }),
      eleccion({ A: 0, B: 0, C: 0 }, { cuando: 40 }),
    ];
    expect(porQueEsSuyo('turnos', 'A', trozo(sola))).toBe('En el 20 solo podía correr A.');
    expect(porQueEsSuyo('turnos', 'A', trozo(sola, otra))).toBe(
      'En el 20 solo podía correr A. Luego se volvió a mirar. En el 30 la cola era A y B. Entró otra vez A, el primero.',
    );
    expect(porQueEsSuyo('turnos', 'A', trozo(sola, otra, ultima))).toContain(
      'Luego se volvió a mirar 2 veces. En el 40 la cola era A, B y C.',
    );
    expect(porQueEsSuyo('turnos', 'A', trozo())).toBe('');
  });

  it('con varias colas, por cuáles ha pasado mientras corría', () => {
    const baja = (nivel: number, cuando: number) => eleccion({ A: nivel }, { nivel, cuando });
    expect(porQueEsSuyo('mlfq', 'A', trozo(baja(2, 0), baja(1, 10)))).toBe(
      'En el 0 solo podía correr A. En el 10 pasó a la cola 1.',
    );
    expect(porQueEsSuyo('mlfq', 'A', trozo(baja(2, 0), baja(1, 10), baja(0, 20)))).toBe(
      'En el 0 solo podía correr A. En el 10 pasó a la cola 1 y en el 20, a la 0.',
    );
    expect(porQueEsSuyo('mlfq', 'A', trozo(baja(2, 0), baja(1, 10), baja(0, 20), baja(2, 25)))).toBe(
      'En el 0 solo podía correr A. En el 10 pasó a la cola 1; en el 20, a la 0, y en el 25, a la 2.',
    );
  });

  it('si se vuelve a mirar al cambiar de cola, no se dice que fuera luego', () => {
    const sola = eleccion({ A: 2 }, { nivel: 2, cuando: 70 });
    const alBajar = eleccion({ B: 1, A: 1 }, { nivel: 1, cuando: 80 });
    const despues = eleccion({ B: 1, A: 1 }, { nivel: 1, cuando: 85 });
    expect(porQueEsSuyo('mlfq', 'A', trozo(sola, alBajar))).toContain(
      'En el 80 pasó a la cola 1. Se volvió a mirar. En el 80 la cola 1 era B y A.',
    );
    expect(porQueEsSuyo('mlfq', 'A', trozo(sola, alBajar, despues))).toContain(
      'En el 80 pasó a la cola 1. Luego se volvió a mirar 2 veces. En el 85',
    );
  });

  it('en el sorteo no se mira: se vuelve a sortear', () => {
    const sorteo = (cuando: number) => eleccion({ A: 5, B: 5 }, { cuando });
    expect(porQueEsSuyo('loteria', 'A', trozo(sorteo(0), sorteo(10)))).toContain(
      ' Luego se volvió a sortear. En el 10 entraban en el sorteo A (5 billetes) y B (5). Salió otra vez uno de los de A.',
    );
  });
});
