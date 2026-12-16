import { describe, expect, it } from 'vitest';
import { avanceEn, dondeSeguir } from './progreso.ts';
import type { Marca } from './progreso.ts';

const leido = (elemento: `seccion:${string}#${string}`): Marca => ({ clase: 'leido', elemento, cuando: 1 });
const posicion = (capitulo: string, seccion: `${string}#${string}`, cuando: number): Marca => ({
  clase: 'posicion',
  elemento: `capitulo:${capitulo}`,
  seccion,
  cuando,
});

describe('progreso', () => {
  it('cuenta los apartados leídos de los que hay ahora', () => {
    const marcas: readonly Marca[] = [
      leido('seccion:tlb#a'),
      leido('seccion:tlb#a'),
      leido('seccion:tlb#c'),
      leido('seccion:tlb#ya-no-existe'),
      { clase: 'marcador', elemento: 'seccion:tlb#b', cuando: 2 },
    ];
    expect(avanceEn(['tlb#a', 'tlb#b', 'tlb#c'], marcas)).toEqual({ leidas: 2, total: 3 });
    expect(avanceEn([], marcas)).toEqual({ leidas: 0, total: 0 });
  });

  it('propone seguir por lo último que se leyó, esté donde esté en la lista', () => {
    const marcas = [
      posicion('tlb', 'tlb#c', 20),
      posicion('cache', 'cache#a', 30),
      posicion('gpu', 'gpu#a', 10),
    ];
    expect(dondeSeguir(marcas)).toBe('cache#a');
    expect(dondeSeguir([posicion('tlb', 'tlb#c', 20), posicion('gpu', 'gpu#a', 20)])).toBe('tlb#c');
    expect(dondeSeguir([leido('seccion:tlb#a')])).toBeNull();
    expect(dondeSeguir([])).toBeNull();
  });
});
