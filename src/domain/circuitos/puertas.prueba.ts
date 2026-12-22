import { describe, expect, it } from 'vitest';
import { BIBLIOTECA, enCascada } from './biblioteca.ts';
import { asentar, avanzar, bitDe, sinTension, tensionDe } from './conduccion.ts';
import {
  abrirHastaPuertas,
  caminoMasLargo,
  contestar,
  evaluadorDe,
  evaluar,
  ordenar,
  pasoDePuertas,
  ponerEntradas,
  sinEncender,
  type OrdenDePuertas,
} from './puertas.ts';
import { aplanar, type Tablero } from './red.ts';
import { aEntero, deEntero } from './tabla.ts';

const cajon = BIBLIOTECA;

function enOrden(tablero: Tablero): OrdenDePuertas {
  const orden = ordenar(abrirHastaPuertas(tablero, cajon));
  if (orden === null) throw new Error('el circuito vuelve sobre sí mismo');
  return orden;
}

describe('abrirHastaPuertas', () => {
  it('deja las NAND y los inversores sin abrir', () => {
    const red = abrirHastaPuertas(BIBLIOTECA['sumador-completo'].tablero, cajon);
    expect(red.puertas).toHaveLength(9);
    expect(red.puertas[0]).toEqual({
      ruta: 'm1/nand-1',
      clase: 'nand',
      entradas: ['a', 'b'],
      salida: 'm1/sin-acarreo',
    });
  });

  it('no admite interruptores sueltos, que no son puertas', () => {
    expect(() => abrirHastaPuertas(BIBLIOTECA.nand.tablero, cajon)).toThrow(RangeError);
  });
});

describe('evaluar', () => {
  it('suma las 65 536 parejas de bytes igual que el lenguaje', () => {
    const sumar = evaluadorDe(enOrden(BIBLIOTECA['sumador-8'].tablero));
    let fallos = 0;
    for (let a = 0; a < 256; a += 1) {
      for (let b = 0; b < 256; b += 1) {
        const bits = sumar({ ...deEntero('a', 8, a), ...deEntero('b', 8, b), entra: 0 });
        if (aEntero('s', 8, bits) + 256 * (bits['sale'] ?? 9) !== a + b) fallos += 1;
      }
    }
    expect(fallos).toBe(0);
  });

  it.each([
    ['suma', 0, 0, (a: number, b: number) => a + b],
    ['resta', 1, 0, (a: number, b: number) => a - b],
    ['Y', 0, 1, (a: number, b: number) => a & b],
    ['O', 1, 1, (a: number, b: number) => a | b],
  ] as const)('la ALU hace la %s de cualquier pareja de cuatro bits', (_, op0, op1, esperado) => {
    const calcular = evaluadorDe(enOrden(BIBLIOTECA['alu-4'].tablero));
    for (let a = 0; a < 16; a += 1) {
      for (let b = 0; b < 16; b += 1) {
        const bits = calcular({ ...deEntero('a', 4, a), ...deEntero('b', 4, b), op0, op1 });
        const resultado = esperado(a, b) & 15;
        expect(aEntero('s', 4, bits)).toBe(resultado);
        expect(bits['cero']).toBe(resultado === 0 ? 1 : 0);
        if (op1 === 1) continue;
        const conSigno = (n: number): number => (n < 8 ? n : n - 16);
        const exacto = op0 === 0 ? conSigno(a) + conSigno(b) : conSigno(a) - conSigno(b);
        expect(bits['desborda']).toBe(exacto < -8 || exacto > 7 ? 1 : 0);
        expect(bits['acarreo']).toBe(op0 === 0 ? Number(a + b > 15) : Number(a >= b));
      }
    }
  });

  it('el sumador y restador avisa de los dos desbordamientos', () => {
    const orden = enOrden(BIBLIOTECA['sumador-restador-4'].tablero);
    const bits = evaluar(orden, { ...deEntero('a', 4, 0b1000), ...deEntero('b', 4, 1), resta: 1 });
    expect([aEntero('s', 4, bits), bits['desborda']]).toEqual([7, 1]);
  });

  it('el comparador reconoce dos palabras iguales y solo esas', () => {
    const orden = enOrden(BIBLIOTECA['iguales-4'].tablero);
    for (let a = 0; a < 16; a += 1) {
      for (let b = 0; b < 16; b += 1) {
        expect(evaluar(orden, { ...deEntero('a', 4, a), ...deEntero('b', 4, b) })['s']).toBe(a === b ? 1 : 0);
      }
    }
  });

  it('el desplazador mueve de 0 a 3 posiciones a la izquierda', () => {
    const orden = enOrden(BIBLIOTECA['desplazador-4'].tablero);
    for (let a = 0; a < 16; a += 1) {
      for (let k = 0; k < 4; k += 1) {
        const bits = evaluar(orden, { ...deEntero('a', 4, a), ...deEntero('mueve', 2, k) });
        expect(aEntero('s', 4, bits)).toBe((a << k) & 15);
      }
    }
  });
});

describe('el tiempo en puertas', () => {
  it('coincide paso a paso con el de los transistores', () => {
    const { tablero } = BIBLIOTECA['sumador-4'];
    const fina = aplanar(tablero, cajon);
    const gruesa = abrirHastaPuertas(tablero, cajon);
    const antes = { ...deEntero('a', 4, 0b0110), ...deEntero('b', 4, 0b1001), entra: 0 } as const;
    const despues = { ...deEntero('a', 4, 0b0111), ...deEntero('b', 4, 0b0001), entra: 1 } as const;
    const mv = (bits: Readonly<Record<string, 0 | 1>>): Record<string, number> =>
      Object.fromEntries(Object.entries(bits).map(([nombre, bit]) => [nombre, tensionDe(bit)]));

    let lecturas = asentar(fina, mv(antes), sinTension(fina, mv(antes)), 100).lecturas;
    let bits = evaluar(enOrden(tablero), antes);
    lecturas = {
      ...lecturas,
      ...Object.fromEntries(
        Object.entries(mv(despues)).map(([nombre, tension]) => [
          nombre,
          { mv: tension, estado: 'alimentado' },
        ]),
      ),
    };
    bits = ponerEntradas(bits, despues);
    for (let paso = 0; paso < 20; paso += 1) {
      for (const nodo of gruesa.nodos) expect(bitDe(lecturas[nodo])).toBe(bits[nodo]);
      lecturas = avanzar(fina, mv(despues), lecturas);
      bits = pasoDePuertas(gruesa, bits);
    }
  });

  it('en 11…1 + 1 el acarreo gasta dos puertas por cifra', () => {
    for (const n of [2, 4, 8, 16, 32, 64]) {
      const red = abrirHastaPuertas(enCascada(n), cajon);
      const unos = Object.fromEntries(Array.from({ length: n }, (_, i) => [`a${i}`, 1 as const]));
      const ceros = Object.fromEntries(Array.from({ length: n }, (_, i) => [`b${i}`, 0 as const]));
      let bits = ponerEntradas(evaluar(enOrden(enCascada(n)), { ...unos, ...ceros, entra: 0 }), { b0: 1 });
      const cambios: Record<string, number> = {};
      for (let paso = 1; paso <= 3 * n + 10; paso += 1) {
        const siguiente = pasoDePuertas(red, bits);
        for (const nodo of ['sale', `s${n - 1}`]) if (siguiente[nodo] !== bits[nodo]) cambios[nodo] = paso;
        bits = siguiente;
      }
      expect(cambios).toEqual({ sale: 2 * n, [`s${n - 1}`]: 2 * n + 1 });
    }
  });

  it('sin encender, no se sabe nada de ninguna salida', () => {
    const red = abrirHastaPuertas(BIBLIOTECA.y.tablero, cajon);
    expect(Object.values(sinEncender(red))).toEqual(red.nodos.map(() => null));
  });
});

describe('ordenar', () => {
  it('pone cada puerta detrás de las que la alimentan y cuenta cuántas lleva delante', () => {
    const { puertas, nivel } = enOrden(BIBLIOTECA.xor.tablero);
    expect(puertas.map(({ ruta }) => ruta)).toEqual(['nand-1', 'nand-2', 'nand-3', 'nand-4']);
    expect(['a', 'nand-1/s', 'nand-2/s', 'nand-3/s', 's'].map((nodo) => nivel[nodo])).toEqual([
      0, 1, 2, 2, 3,
    ]);
  });

  it('el camino más largo de una cascada de n bits tiene 2n + 4 puertas', () => {
    for (const n of [1, 2, 4, 8, 64]) {
      const orden = enOrden(enCascada(n));
      expect(orden.nivel['sale']).toBe(2 * n + 3);
      expect(Math.max(...Object.values(orden.nivel))).toBe(n === 1 ? 6 : 2 * n + 4);
      expect(caminoMasLargo(orden)).toHaveLength(n === 1 ? 6 : 2 * n + 4);
    }
  });

  it('el camino más largo es una cadena: cada puerta alimenta a la siguiente', () => {
    const camino = caminoMasLargo(enOrden(enCascada(4)));
    camino.slice(1).forEach((puerta, i) => {
      expect(puerta.entradas).toContain(camino[i]?.salida);
    });
    expect(camino.at(-1)?.salida).toBe('s3');
  });

  it('un circuito que vuelve sobre sí mismo no se puede ordenar', () => {
    const cruzadas: Tablero = {
      entradas: ['pon', 'quita'],
      salidas: ['q'],
      piezas: [
        { id: 'x', clase: 'nand', en: [0, 0] },
        { id: 'y', clase: 'nand', en: [0, 1] },
      ],
      cables: [
        ['pon', 'x/a'],
        ['quita', 'y/b'],
        ['x/s', 'y/a'],
        ['y/s', 'x/b'],
        ['x/s', 'q'],
      ],
    };
    expect(ordenar(abrirHastaPuertas(cruzadas, cajon))).toBeNull();
  });
});

describe('contestar', () => {
  it.each([
    ['nand', [0, null], 1],
    ['nand', [1, null], null],
    ['nand', [1, 1], 0],
    ['nor', [1, null], 0],
    ['nor', [0, null], null],
    ['nor', [0, 0], 1],
    ['no', [null], null],
    ['no', [0], 1],
    ['no', [1], 0],
  ] as const)('%s de %j', (clase, entradas, esperado) => {
    expect(contestar(clase, entradas)).toBe(esperado);
  });
});
