import { describe, expect, it } from 'vitest';
import { componerPorId, idsDeLaminas } from './registro.ts';

describe('las láminas del libro', () => {
  it('hay al menos una', () => {
    expect(idsDeLaminas().length).toBeGreaterThan(0);
  });

  it.each(idsDeLaminas())('«%s» se compone sin un solo problema', (id) => {
    expect(componerPorId(id).problemas).toEqual([]);
  });
});
