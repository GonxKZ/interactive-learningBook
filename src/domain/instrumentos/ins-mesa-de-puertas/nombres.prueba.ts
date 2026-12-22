import { describe, expect, it } from 'vitest';
import { BIBLIOTECA, enCascada, tablero } from '../../circuitos/biblioteca.ts';
import type { Caja, Tablero } from '../../circuitos/red.ts';
import { redDe } from './circuito.ts';
import { decirToma, nombrarHilo, titularHilo } from './nombres.ts';

const SIN_CAJAS: readonly Caja[] = [];
const en = (mesa: Tablero) => ({ tablero: mesa, cajas: SIN_CAJAS });
const CONTACTOS = tablero(
  'x y → s',
  {
    x1: ['trabajo', 1, 1],
    y1: ['trabajo', 1, 2],
    x2: ['reposo', 3, 1],
    y2: ['trabajo', 3, 2],
    bombilla: ['resistencia', 5, 3],
  },
  [
    'x x1/mando x2/mando',
    'y y1/mando y2/mando',
    'x1/abajo y1/arriba',
    'x2/abajo y2/arriba',
    'y1/abajo y2/abajo bombilla/arriba',
  ],
);

describe('un hilo se llama como lo que une', () => {
  it.each([
    ['la pila', BIBLIOTECA.nand.tablero, 'vdd', 'la alimentación'],
    ['tierra', BIBLIOTECA.nand.tablero, 'gnd', 'tierra'],
    ['una entrada', BIBLIOTECA.nand.tablero, 'a', '`a`'],
    ['dos transistores', BIBLIOTECA.nand.tablero, 'n1/abajo', 'el hilo entre `n1` y `n2`'],
    ['la salida de una puerta', BIBLIOTECA.xor.tablero, 'nand-1/s', 'la salida de la NAND 1'],
    ['una puerta con nombre', BIBLIOTECA.y.tablero, 'puerta/s', 'la salida de `puerta`'],
    ['una caja que suma', BIBLIOTECA['sumador-completo'].tablero, 'm1/s', 'la suma de `m1`'],
    ['un acarreo', enCascada(4), 'suma-2/acarreo', 'el acarreo de la tercera cifra'],
    [
      'dentro de una caja',
      enCascada(4),
      'suma-2/m1/nand-1/s',
      'la salida de la NAND 1 de `m1` de la tercera cifra',
    ],
    [
      'dentro de una puerta',
      BIBLIOTECA.xor.tablero,
      'nand-3/n1/abajo',
      'el hilo entre `n1` y `n2` de la NAND 3',
    ],
    ['contactos iguales', CONTACTOS, 'x1/abajo', 'el hilo entre los contactos de `x` e `y`'],
    [
      'contactos distintos',
      CONTACTOS,
      'x2/abajo',
      'el hilo entre el contacto de reposo de `x` y el de trabajo de `y`',
    ],
    ['la bombilla', CONTACTOS, 'y1/abajo', 'el hilo entre los contactos de `y` y la bombilla'],
    ['un cabo de la bombilla', CONTACTOS, 'bombilla/abajo', 'el hilo que sale de la bombilla'],
  ])('%s', (_, mesa, nodo, nombre) => {
    expect(nombrarHilo(en(mesa), nodo)).toBe(nombre);
  });

  it('en una nota empieza por mayúscula y sin artículo', () => {
    expect(titularHilo(en(BIBLIOTECA.xor.tablero), 'nand-1/s')).toBe('Salida de la NAND 1');
    expect(titularHilo(en(BIBLIOTECA.nand.tablero), 'n1/abajo')).toBe('Hilo entre `n1` y `n2`');
  });

  it('ningún hilo de la mesa enseña su identificador', () => {
    const { nand, nor, xor, mitad, semisumador } = BIBLIOTECA;
    for (const { tablero: mesa } of [nand, nor, xor, mitad, semisumador, BIBLIOTECA['sumador-completo']]) {
      const { nodos } = redDe(en(mesa));
      for (const nodo of nodos) expect(nombrarHilo(en(mesa), nodo)).not.toMatch(/\w\/\w/u);
    }
  });
});

describe('las tomas', () => {
  it.each([
    ['p2/mando', 'el mando de `p2`'],
    ['n1/arriba', 'el extremo de arriba de `n1`'],
    ['a', '`a`'],
    ['vdd', 'la alimentación'],
  ])('%s', (terminal, nombre) => {
    expect(decirToma(en(BIBLIOTECA.nand.tablero), terminal)).toBe(nombre);
  });

  it('las de una caja, por su puerto', () => {
    expect(decirToma(en(BIBLIOTECA.xor.tablero), 'nand-2/b')).toBe('la entrada `b` de la NAND 2');
    expect(decirToma(en(BIBLIOTECA.semisumador.tablero), 'mitad/sin-acarreo')).toBe(
      'el acarreo negado de `mitad`',
    );
  });
});
