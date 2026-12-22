import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-con-y-sin-sistema/lamina.ts';
import { hojasDe, montaje, MONTONES } from '#contenido/laminas/lam-con-y-sin-sistema/montaje.ts';
import type { EstadoDeLasDos } from '#contenido/laminas/lam-con-y-sin-sistema/montaje.ts';

const PARADAS: EstadoDeLasDos = { ordenador: null, chip: null };
const pasosDe = (id: string): readonly string[] =>
  lamina.recorridos.find((recorrido) => recorrido.id === id)?.pasos.map(({ pieza }) => pieza) ?? [];

describe('las hojas', () => {
  it('hay tantas como hacen falta para los bytes de cada memoria', () => {
    expect(MONTONES.map(({ bytes }) => hojasDe(bytes))).toEqual([4, 535, 32, 2]);
    expect(
      montaje(PARADAS).solidos.flatMap(({ copias }) => (copias === undefined ? [] : [copias.cuantas[1]])),
    ).toEqual([4, 535, 32, 2]);
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(PARADAS).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('la luz sigue los dos recorridos de la lámina, con los mismos sólidos', () => {
    const nombres = montaje(PARADAS).solidos.map(({ id }) => id);
    expect(new Set(nombres).size).toBe(nombres.length);
    const luces = (estado: EstadoDeLasDos) =>
      montaje(estado).solidos.flatMap(({ id, luz }) => (luz === 1 && id.startsWith('va-por') ? [id] : []));
    expect(luces(PARADAS)).toEqual([]);
    for (const pieza of pasosDe('en-el-ordenador')) {
      const estado = { ordenador: pieza, chip: null };
      expect(montaje(estado).solidos.map(({ id }) => id)).toEqual(nombres);
      expect([pieza, ...luces(estado)]).toEqual([pieza, 'va-por-el-ordenador']);
    }
    for (const pieza of pasosDe('en-el-chip')) {
      expect([pieza, ...luces({ ordenador: null, chip: pieza })]).toEqual([pieza, 'va-por-el-chip']);
    }
  });

  it('al despiezar, la luz sube con su tarjeta', () => {
    const { solidos } = montaje({ ordenador: 'ordenador/linux', chip: 'chip/main' });
    const de = (cual: string) => {
      const { aparte, turno } = solidos.find(({ id }) => id === cual) ?? {};
      return [aparte, turno];
    };
    expect(de('va-por-el-ordenador')).toEqual(de('tarjeta-ordenador/linux'));
    expect(de('va-por-el-chip')).toEqual(de('tarjeta-chip/main'));
    expect(de('va-por-el-chip')[0]).toEqual([0, 12, 0]);
  });
});
