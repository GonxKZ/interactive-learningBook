import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { comparar, compararVersiones, trocear } from './comparar.ts';
import type { Cambio } from './comparar.ts';

/** Listas con pocos símbolos distintos, para que se repitan y haya mucho en común. */
const lista = fc.array(fc.constantFrom('a', 'b', 'c', 'd'), { maxLength: 14 });

/** La subsecuencia común más larga, por programación dinámica: otra forma de calcular lo mismo. */
function lcs(a: readonly string[], b: readonly string[]): number {
  const tabla = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const fila = tabla[i] ?? [];
      const arriba = tabla[i - 1] ?? [];
      fila[j] = a[i - 1] === b[j - 1] ? (arriba[j - 1] ?? 0) + 1 : Math.max(arriba[j] ?? 0, fila[j - 1] ?? 0);
    }
  }
  return tabla[a.length]?.[b.length] ?? 0;
}

const rehacer = (cambios: readonly Cambio[], a: readonly string[], b: readonly string[]) => ({
  antes: cambios.flatMap((c) => (c.tipo === 'anadida' ? [] : [a[c.antes]])),
  despues: cambios.flatMap((c) => (c.tipo === 'quitada' ? [] : [b[c.despues]])),
});

describe('leyes de la comparación', () => {
  test.prop([lista, lista])(
    'con lo igual y lo quitado se rehace la primera lista; con lo igual y lo añadido, la segunda',
    (a, b) => {
      const cambios = comparar(a, b);
      expect(rehacer(cambios, a, b)).toEqual({ antes: a, despues: b });
      for (const c of cambios) if (c.tipo === 'igual') expect(a[c.antes]).toBe(b[c.despues]);
    },
  );

  test.prop([lista, lista])('el camino es el más corto posible', (a, b) => {
    const distintos = comparar(a, b).filter((c) => c.tipo !== 'igual').length;
    expect(distintos).toBe(a.length + b.length - 2 * lcs(a, b));
  });

  test.prop([lista, lista])('en cada tramo de cambios, lo quitado va antes que lo añadido', (a, b) => {
    let vistoAnadido = false;
    for (const c of comparar(a, b)) {
      if (c.tipo === 'igual') vistoAnadido = false;
      else if (c.tipo === 'anadida') vistoAnadido = true;
      else expect(vistoAnadido).toBe(false);
    }
  });

  test.prop([fc.string({ maxLength: 40 })])('trocear una línea no pierde ni añade nada', (linea) => {
    expect(trocear(linea).join('')).toBe(linea);
    for (const trozo of trocear(linea)) expect(trozo).not.toBe('');
  });

  const lineas = fc.array(
    fc.constantFrom('int x = 1;', 'int x = 2;', 'return x;', '}', 'static int y;', ''),
    {
      maxLength: 10,
    },
  );
  const numeradas = (textos: readonly string[]) => textos.map((texto, i) => ({ numero: i + 1, texto }));

  test.prop([lineas, lineas])(
    'las dos versiones se leen enteras en la lista, y lo señalado cae dentro de su línea',
    (a, b) => {
      const renglones = compararVersiones(numeradas(a), numeradas(b));
      const antes = renglones.flatMap((r) =>
        r.tipo === 'igual' ? [r.antes] : r.tipo === 'quitada' ? [r.linea] : [],
      );
      const despues = renglones.flatMap((r) =>
        r.tipo === 'igual' ? [r.despues] : r.tipo === 'anadida' ? [r.linea] : [],
      );
      expect(antes).toEqual(numeradas(a));
      expect(despues).toEqual(numeradas(b));
      for (const renglon of renglones) {
        if (renglon.tipo === 'igual') continue;
        let fin = 0;
        for (const { desde, hasta } of renglon.cambios) {
          expect(desde).toBeGreaterThanOrEqual(fin);
          expect(hasta).toBeGreaterThan(desde);
          expect(hasta).toBeLessThanOrEqual(renglon.linea.texto.length);
          fin = hasta;
        }
      }
    },
  );
});
