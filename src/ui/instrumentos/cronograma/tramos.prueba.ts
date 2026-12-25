import { describe, expect, it } from 'vitest';
import { tramosLlenos } from './tramos.ts';

describe('los tramos llenos de una señal', () => {
  it('junta los pasos seguidos', () => {
    expect(tramosLlenos([true, true, false, false, true])).toEqual([
      { desde: 0, hasta: 2 },
      { desde: 4, hasta: 5 },
    ]);
  });

  it('no da ninguno si no hay nada lleno', () => {
    expect(tramosLlenos([false, false])).toEqual([]);
    expect(tramosLlenos([])).toEqual([]);
  });
});
