import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from './biblioteca.ts';
import { abrirHastaPuertas, evaluadorDe, ordenar, type OrdenDePuertas } from './puertas.ts';
import { defectosDeTablero } from './red.ts';
import { medidasDe, sumadorDe, DISENOS } from './sumadores.ts';
import { aEntero, deEntero, tablaDe } from './tabla.ts';

const orden = (diseno: (typeof DISENOS)[number], n: number): OrdenDePuertas => {
  const hecho = ordenar(abrirHastaPuertas(sumadorDe(diseno, n), BIBLIOTECA));
  if (hecho === null) throw new Error('el sumador vuelve sobre sí mismo');
  return hecho;
};

describe('las dos cajas que anticipan el acarreo', () => {
  it('fundir dos grupos: genera si genera el de arriba, o si propaga el de arriba y genera el de abajo', () => {
    for (const { entradas, salidas } of tablaDe(BIBLIOTECA.funde.tablero, BIBLIOTECA)) {
      const { g1 = 0, p1 = 0, g0 = 0, p0 = 0 } = entradas;
      expect(salidas).toEqual([g1 | (p1 & g0), p1 & p0]);
    }
  });

  it('llevar el acarreo por encima de un grupo', () => {
    for (const { entradas, salidas } of tablaDe(BIBLIOTECA.lleva.tablero, BIBLIOTECA)) {
      const { g = 0, p = 0, c = 0 } = entradas;
      expect(salidas).toEqual([g | (p & c)]);
    }
  });
});

describe.each(DISENOS)('el sumador %s', (diseno) => {
  it('es un tablero bien hecho en cualquier tamaño', () => {
    for (const n of [4, 8, 16, 32, 64])
      expect(defectosDeTablero(sumadorDe(diseno, n), BIBLIOTECA)).toEqual([]);
  });

  it('suma todas las parejas de cuatro bits, con y sin acarreo de entrada', () => {
    const sumar = evaluadorDe(orden(diseno, 4));
    let fallos = 0;
    for (let caso = 0; caso < 512; caso += 1) {
      const [a, b, entra] = [caso & 15, (caso >> 4) & 15, caso >> 8 === 1 ? 1 : 0] as const;
      const bits = sumar({ ...deEntero('a', 4, a), ...deEntero('b', 4, b), entra });
      if (aEntero('s', 4, bits) + 16 * (bits['sale'] ?? Number.NaN) !== a + b + entra) fallos += 1;
    }
    expect(fallos).toBe(0);
  });
});

describe('medidasDe', () => {
  it('compara los tres diseños de 64 bits', () => {
    expect(DISENOS.map((diseno) => [diseno, medidasDe(diseno, 64)])).toEqual([
      ['cascada', { puertas: 576, transistores: 2304, camino: 132, reparto: 3 }],
      ['bloques', { puertas: 1088, transistores: 3840, camino: 42, reparto: 6 }],
      ['arbol', { puertas: 1539, transistores: 5258, camino: 18, reparto: 34 }],
    ]);
  });
});
