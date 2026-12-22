import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { mentiras, programas } from './_pruebas/programas.ts';

describe('el visor no miente', () => {
  test.prop([programas], { numRuns: casos(1500) })('todo origen que afirma es el verdadero', (uno) => {
    expect(mentiras(uno).falsas).toEqual([]);
  });

  it('y no se calla: de la mayoría de lo que cambia sabe decir el origen', () => {
    const muestra = fc.sample(programas, { numRuns: 400, seed: 45 }).map(mentiras);
    const dichas = muestra.reduce((suma, uno) => suma + uno.dichas, 0);
    const total = muestra.reduce((suma, uno) => suma + uno.total, 0);
    expect(dichas / total).toBeGreaterThan(0.5);
  });
});
