import { describe, expect, it } from 'vitest';
import { laQueSeCumple } from './apuestas.ts';

describe('laQueSeCumple', () => {
  it('devuelve la posición de la única condición cierta', () => {
    expect(laQueSeCumple(true, false, false)).toBe(0);
    expect(laQueSeCumple(false, false, true)).toBe(2);
  });

  it('devuelve −1 si no se cumple ninguna o se cumplen varias', () => {
    expect(laQueSeCumple(false, false)).toBe(-1);
    expect(laQueSeCumple(true, false, true)).toBe(-1);
    expect(laQueSeCumple(true, true)).toBe(-1);
  });
});
