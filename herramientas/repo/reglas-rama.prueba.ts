import { describe, expect, it } from 'vitest';
import { defectosDeRama } from './reglas-rama.ts';

describe('nombre de rama', () => {
  it.each(['main', 'feat/lab03-memoria-virtual', 'fix/foco', 'docs/adr-2', 'chore/cimientos'])(
    'acepta %s',
    (rama) => {
      expect(defectosDeRama(rama)).toEqual([]);
    },
  );

  it.each([
    'contenido/v4-tipos',
    'feat/',
    'feat/Memoria',
    'feat/memoria_virtual',
    'feat/memoria--virtual',
    'feat/-memoria',
    'feat/memoria-',
    'feat/a/b',
    'memoria-virtual',
    'xfeat/memoria',
    '',
  ])('rechaza «%s»', (rama) => {
    expect(defectosDeRama(rama)).toEqual([
      'debe ser «tipo/resumen-con-guiones» con tipo en {feat, fix, docs, test, refactor, perf, style, build, ci, chore, revert}',
    ]);
  });

  it('limita el largo a 60 caracteres', () => {
    expect(defectosDeRama(`feat/${'a'.repeat(55)}`)).toEqual([]);
    expect(defectosDeRama(`feat/${'a'.repeat(56)}`)).toEqual(['supera 60 caracteres']);
  });
});
