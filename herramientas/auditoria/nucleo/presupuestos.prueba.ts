import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { enTabla, incumplidos, LIMITES, mediana } from './presupuestos.ts';
import type { Medida } from './presupuestos.ts';

const JUSTA: Medida = {
  pagina: '/libro/dram/',
  veces: 3,
  pintura: 999,
  respuesta: 49,
  movimiento: 0.004,
  bloqueo: 49,
  codigo: 59_999,
  notas: { rendimiento: 100, accesibilidad: 100, practicas: 100, buscadores: 100 },
  detalles: [],
};

describe('los límites', () => {
  it('se cumplen por debajo, y llegar a ellos ya no vale', () => {
    expect(incumplidos(JUSTA)).toEqual([]);
    const pasada = { ...JUSTA, pintura: 1000, respuesta: 50, movimiento: 0.005, bloqueo: 50, codigo: 60_000 };
    expect(incumplidos(pasada).map(({ que }) => que)).toEqual([
      'lo más grande se pinta',
      'respuesta a un toque',
      'lo que se mueve solo',
      'hilo ocupado',
      'código al abrir',
    ]);
  });

  it('las cuatro notas son cien', () => {
    const notas = { ...JUSTA.notas, buscadores: 99 };
    expect(incumplidos({ ...JUSTA, notas })).toEqual([
      { que: 'nota de buscadores', limite: '100', sale: '99' },
    ]);
  });

  it('lo que no se ha podido medir no se da por bueno', () => {
    expect(incumplidos({ ...JUSTA, respuesta: null })).toEqual([
      { que: 'respuesta a un toque', limite: 'menos de 50 ms', sale: 'sin medir' },
    ]);
  });

  it('un número que no es un número no cumple nada', () => {
    const rota = { ...JUSTA, respuesta: NaN, codigo: NaN, notas: { ...JUSTA.notas, buscadores: NaN } };
    expect(incumplidos(rota).map(({ que, sale }) => `${que}: ${sale}`)).toEqual([
      'respuesta a un toque: sin medir',
      'código al abrir: sin medir',
      'nota de buscadores: sin medir',
    ]);
  });

  it('se dicen con su unidad, como en el libro', () => {
    const [codigo] = incumplidos({ ...JUSTA, codigo: 85_640 });
    expect(codigo).toEqual({ que: 'código al abrir', limite: 'menos de 60 kB', sale: '85,6 kB' });
    const [pintura] = incumplidos({ ...JUSTA, pintura: 1234 });
    expect(pintura).toEqual({ que: 'lo más grande se pinta', limite: 'menos de 1000 ms', sale: '1234 ms' });
  });
});

describe('la mediana', () => {
  it('es la de en medio, y con dos, la peor', () => {
    expect(mediana([30, 10, 20])).toBe(20);
    expect(mediana([10, 20])).toBe(20);
    expect(mediana([])).toBeNull();
  });

  it('lo que falta cuenta como lo peor: una vez perdida no estropea la medida, y dos de tres sí', () => {
    expect(mediana([20, null, 10])).toBe(20);
    expect(mediana([null, null, 900])).toBeNull();
    expect(mediana([NaN, 10])).toBeNull();
  });

  test.prop([fc.array(fc.double({ min: 0, max: 1e6, noNaN: true }), { minLength: 1, maxLength: 15 })])(
    'es una de las medidas, y no la tapa una sola que se dispare',
    (medidas) => {
      const suya = mediana(medidas) ?? NaN;
      expect(medidas).toContain(suya);
      if (medidas.length >= 3) expect(mediana([...medidas.slice(1), null])).not.toBeNull();
    },
  );
});

it('la tabla lleva una página por renglón y señala lo que se pasa', () => {
  const tabla = enTabla([JUSTA, { ...JUSTA, pagina: '/libro/raft/', bloqueo: 180 }]);
  const renglones = tabla.split('\n');
  expect(renglones).toHaveLength(4);
  expect(renglones[2]).toBe('| /libro/dram/ | 999 ms | 49 ms | 0 | 49 ms | 60 kB | 100 / 100 / 100 / 100 |');
  expect(renglones[3]).toContain('| **180 ms** |');
  expect(LIMITES.codigo).toBe(60_000);
});
