import { fc } from '@fast-check/vitest';
import { afterEach, describe, expect, it } from 'vitest';
import { casos } from './casos.ts';

const deAntes = fc.readConfigureGlobal();

describe('los casos de una propiedad', () => {
  afterEach(() => {
    fc.configureGlobal(deAntes);
  });

  it('son los suyos si no se pide otra cosa', () => {
    fc.resetConfigureGlobal();
    expect(casos(400)).toBe(400);
  });

  it('son los que se piden para todo el proyecto, sean más o menos que los suyos', () => {
    fc.configureGlobal({ numRuns: 1000 });
    expect([casos(60), casos(2000)]).toEqual([1000, 1000]);
  });
});
