import { describe, expect, it } from 'vitest';
import { explorar } from './exploracion.ts';
import { CATALOGO, dosCerrojos } from './programas.ts';

/** Cómo llaman a cada programa en los artículos, y todos los finales que permite C++. */
const ESPERADOS: Readonly<Record<string, readonly [sigla: string | undefined, finales: readonly string[]]>> =
  {
    cruzados: ['SB', ['r1 = 0, r2 = 0', 'r1 = 0, r2 = 1', 'r1 = 1, r2 = 0', 'r1 = 1, r2 = 1']],
    mensaje: ['MP', ['r1 = 0, r2 = 0', 'r1 = 0, r2 = 1', 'r1 = 1, r2 = 0', 'r1 = 1, r2 = 1']],
    bandera: [undefined, ['r1 = 0', 'r1 = 1, r2 = 42']],
    // El final en que los dos leen un 1 lo permite la norma y lo prohíbe RC11, que es lo que sigue la mesa.
    adelantados: ['LB', ['r1 = 0, r2 = 0', 'r1 = 0, r2 = 1', 'r1 = 1, r2 = 0']],
    cadena: ['WRC', ['r1 = 0, r2 = 0', 'r1 = 1, r2 = 0', 'r1 = 1, r2 = 1, r3 = 42']],
    'cuatro-escrituras': ['2+2W', ['x = 1, y = 1', 'x = 1, y = 2', 'x = 2, y = 1', 'x = 2, y = 2']],
    'dos-cerrojos': [undefined, ['n = 2', 'se quedan esperando']],
    giratorio: [undefined, ['n = 2']],
  };

describe('el catálogo', () => {
  it.each(Object.entries(ESPERADOS))('%s', (id, [sigla, finales]) => {
    const suyo = CATALOGO.find((uno) => uno.id === id);
    if (suyo === undefined) throw new Error(`falta «${id}»`);
    expect(suyo.sigla).toBe(sigla);
    expect(explorar(suyo.programa, 'cpp')?.finales.toSorted()).toEqual(finales);
  });

  it('usa las siglas de los artículos', () => {
    expect(CATALOGO.flatMap(({ sigla }) => sigla ?? [])).toEqual([
      'SB',
      'MP',
      'LB',
      'WRC',
      'IRIW',
      'CoRR',
      '2+2W',
      'SB+fences',
      'SB+rfis',
    ]);
  });

  it('cada programa tiene un nombre corto para elegirlo y un título', () => {
    for (const { id, titulo } of CATALOGO) {
      expect(id).toMatch(/^[a-z]+(?:-[a-z]+)*$/u);
      expect(titulo, id).toMatch(/^\p{Lu}[\p{L} ]+$/u);
    }
  });

  it('en «Un tercero suma en medio», la suma no corta la sincronización', () => {
    const finales = explorar(
      CATALOGO.find(({ id }) => id === 'en-medio-de-dos')?.programa ?? dosCerrojos,
      'cpp',
    );
    expect(finales?.finales.toSorted()).toEqual(['r1 = 0', 'r1 = 1', 'r1 = 2, r2 = 42']);
  });
});
