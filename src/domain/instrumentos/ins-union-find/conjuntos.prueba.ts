import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, test } from 'vitest';
import {
  alturaDe,
  aplanar,
  caminoDe,
  colgar,
  grupoDe,
  jefeDe,
  losQueSeAplanan,
  profundidadDe,
  sueltos,
} from './conjuntos.ts';
import type { Conjuntos } from './conjuntos.ts';

/** 0 → 1 → 2 → 3, y el 4 solo. */
const CADENA = [1, 2, 3, 3, 4];

describe('subir', () => {
  test('el camino empieza en el elemento y acaba en el jefe', () => {
    expect(caminoDe(CADENA, 0)).toEqual([0, 1, 2, 3]);
    expect(caminoDe(CADENA, 3)).toEqual([3]);
    expect(jefeDe(CADENA, 1)).toBe(3);
    expect(jefeDe(CADENA, 4)).toBe(4);
  });

  test('la profundidad son los enlaces, y la altura, la mayor de todas', () => {
    expect([0, 1, 2, 3, 4].map((quien) => profundidadDe(CADENA, quien))).toEqual([3, 2, 1, 0, 0]);
    expect(alturaDe(CADENA)).toBe(3);
    expect(alturaDe([])).toBe(0);
    expect(alturaDe(sueltos(4).padre)).toBe(0);
  });

  test('un grupo son todos los que llegan al mismo jefe', () => {
    expect(grupoDe(CADENA, 3)).toEqual([0, 1, 2, 3]);
    expect(grupoDe(CADENA, 4)).toEqual([4]);
    expect(grupoDe(CADENA, 0)).toEqual([]);
  });

  test('con un ciclo, que no puede haberlo, el camino se corta', () => {
    expect(caminoDe([1, 0], 0)).toHaveLength(3);
  });
});

describe('aplanar', () => {
  test('todos los del camino quedan colgando del jefe, y nadie más se mueve', () => {
    // El 5 cuelga del 0, que está en el camino, y sigue colgando de él.
    expect(aplanar([1, 2, 3, 3, 4, 0], [0, 1, 2, 3])).toEqual([3, 3, 3, 3, 4, 0]);
  });

  test('el jefe y el que ya cuelga de él no cambian', () => {
    expect(losQueSeAplanan([0, 1, 2, 3])).toEqual([0, 1]);
    expect(losQueSeAplanan([2, 3])).toEqual([]);
    expect(losQueSeAplanan([3])).toEqual([]);
    expect(aplanar(CADENA, [2, 3])).toEqual(CADENA);
    expect(aplanar(CADENA, [])).toEqual(CADENA);
  });
});

describe('colgar', () => {
  const con = (padre: readonly number[], rango: readonly number[]): Conjuntos => ({ padre, rango });

  test('sin mirar el rango, el primero cuelga siempre del segundo', () => {
    expect(colgar(con([0, 1], [3, 0]), 0, 1, false)).toEqual({
      conjuntos: { padre: [1, 1], rango: [3, 0] },
      ...{ quien: 0, de: 1, motivo: 'sin-mirar' },
    });
  });

  test('con el rango cuelga el que tiene menos, sea cual sea', () => {
    expect(colgar(con([0, 1], [3, 0]), 0, 1, true)).toEqual({
      conjuntos: { padre: [0, 0], rango: [3, 0] },
      ...{ quien: 1, de: 0, motivo: 'menos-rango' },
    });
    expect(colgar(con([0, 1], [0, 3]), 0, 1, true)).toMatchObject({ quien: 0, de: 1, motivo: 'menos-rango' });
  });

  test('si empatan, cuelga el primero y sube el rango del otro', () => {
    expect(colgar(con([0, 1], [2, 2]), 0, 1, true)).toEqual({
      conjuntos: { padre: [1, 1], rango: [2, 3] },
      ...{ quien: 0, de: 1, motivo: 'empate' },
    });
  });
});

const PAREJAS = fc.array(fc.tuple(fc.nat(15), fc.nat(15)), { maxLength: 40 });

/** Lo mismo que hace `conjuntos.hpp`, escrito sin mirar lo de aquí: solo dice en qué grupo está cada uno. */
function grupos(parejas: readonly (readonly [number, number])[]): readonly number[] {
  let de = Array.from({ length: 16 }, (_, quien) => quien);
  for (const [uno, otro] of parejas) {
    const [viejo, nuevo] = [de[uno], de[otro]];
    de = de.map((grupo) => (grupo === viejo && nuevo !== undefined ? nuevo : grupo));
  }
  return de;
}

propiedad.prop([PAREJAS, fc.boolean(), fc.boolean()])(
  'dos elementos acaban con el mismo jefe solo si alguna cadena de uniones los junta',
  (parejas, porRango, aplanando) => {
    let conjuntos = sueltos(16);
    for (const [uno, otro] of parejas) {
      for (const quien of aplanando ? [uno, otro] : []) {
        conjuntos = { ...conjuntos, padre: aplanar(conjuntos.padre, caminoDe(conjuntos.padre, quien)) };
      }
      const [jefe, delOtro] = [jefeDe(conjuntos.padre, uno), jefeDe(conjuntos.padre, otro)];
      if (jefe !== delOtro) ({ conjuntos } = colgar(conjuntos, jefe, delOtro, porRango));
    }
    const de = grupos(parejas);
    for (const [uno] of de.entries()) {
      for (const [otro] of de.entries()) {
        expect(jefeDe(conjuntos.padre, uno) === jefeDe(conjuntos.padre, otro)).toBe(de[uno] === de[otro]);
      }
    }
    if (porRango) expect(alturaDe(conjuntos.padre)).toBeLessThanOrEqual(4);
  },
);
