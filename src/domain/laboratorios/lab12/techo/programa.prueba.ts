import { describe, expect, it } from 'vitest';
import { PROGRAMA, TODOS, aLaVez, aprovecha, claveDe, gastoDe } from './programa.ts';
import type { Programa } from './programa.ts';

const gasto = (cambios: Partial<Programa>) => gastoDe({ ...PROGRAMA, ...cambios });
const float = { precision: 'float', operacion: 'fma', lee: 8 } as const;

describe('lo que gasta cada programa', () => {
  it('copiar un float lee cuatro bytes y escribe otros cuatro, sin hacer cuentas', () => {
    expect(gasto({ nombre: 'copia' })).toEqual({ flop: 0, memoria: 8, l2: 8, l1: 8, ...float });
  });

  it('el producto escalar lee dos números para una multiplicación y una suma', () => {
    expect(gasto({ nombre: 'escalar' })).toEqual({ flop: 2, memoria: 8, l2: 8, l1: 8, ...float });
  });

  it('en matriz por vector, el vector ya está en la L1', () => {
    expect(gasto({ nombre: 'matriz-vector' })).toEqual({ flop: 2, memoria: 4, l2: 4, l1: 8, ...float });
  });

  it('las cuentas a medida cuentan los bytes de los sitios por los que pasan', () => {
    expect(gasto({ cuentas: 8 })).toEqual({ flop: 16, memoria: 4, l2: 4, l1: 4, ...float });
    expect(gasto({ cuentas: 8, sitio: 'l2' })).toEqual({ flop: 16, memoria: 0, l2: 4, l1: 4, ...float });
    expect(gasto({ cuentas: 8, sitio: 'l1', operacion: 'suma', precision: 'double' })).toEqual({
      flop: 8,
      memoria: 0,
      l2: 0,
      l1: 8,
      lee: 8,
      precision: 'double',
      operacion: 'suma',
    });
  });

  it('una tesela con el doble de lado hace cuatro veces más con el doble de datos', () => {
    // 16 × 16 resultados piden 32 números; cada hilo lee 2 de la compartida para una FMA, y de uno en uno.
    expect(gasto({ nombre: 'matriz-matriz', tesela: 16 })).toEqual({
      ...float,
      flop: 512,
      memoria: 128,
      l2: 128,
      l1: 2048,
      lee: 4,
    });
    expect(gasto({ nombre: 'matriz-matriz', tesela: 32 })).toEqual({
      ...float,
      flop: 2048,
      memoria: 256,
      l2: 256,
      l1: 4096,
    });
  });

  it('calcular a la vez teselas que comparten datos solo ahorra bytes de la memoria', () => {
    const de = (orden: Programa['orden']) => gasto({ nombre: 'matriz-matriz', tesela: 32, orden });
    // En una fila, las 216 comparten el panel de A: 217 paneles en vez de 432.
    expect(de('filas').memoria).toBeCloseTo((256 * 217) / 432, 9);
    // Seis cuadros seguidos: 6 paneles de A y 36 de B.
    expect(de('cuadro').memoria).toBeCloseTo((256 * 42) / 432, 9);
    expect([de('filas').l2, de('cuadro').l2]).toEqual([256, 256]);
    expect([de('filas').l1, de('cuadro').l1]).toEqual([4096, 4096]);
  });
});

describe('lo que comparten las teselas que se calculan a la vez', () => {
  it('son las que caben en los 36 SM', () => {
    expect([16, 32, 64, 128].map(aLaVez)).toEqual([216, 216, 144, 72]);
    expect(aLaVez(256)).toBe(36);
  });

  it('repartidas no comparten nada mientras haya filas para todas', () => {
    expect([16, 32].map((tesela) => aprovecha(tesela, 'disperso'))).toEqual([1, 1]);
    // Con 64 hay 128 filas de teselas para 144, y con 128 hay 64 para 72: 16 y 8 repiten fila y columna.
    expect([64, 128].map((tesela) => aprovecha(tesela, 'disperso'))).toEqual([288 / 256, 144 / 128]);
  });

  it('en filas, las que no caben en la primera siguen en la segunda', () => {
    expect(aprovecha(16, 'filas')).toBe(432 / 217);
    expect([64, 128].map((tesela) => aprovecha(tesela, 'filas'))).toEqual([288 / 130, 144 / 66]);
  });

  it('en cuadros de 6 × 6 comparten la fila seis y, entre cuadros, también', () => {
    expect(aprovecha(32, 'cuadro')).toBe(432 / 42);
    expect([64, 128].map((tesela) => aprovecha(tesela, 'cuadro'))).toEqual([288 / 30, 144 / 18]);
  });

  it('un cuadro que no cabe a lo ancho empieza otra fila de cuadros', () => {
    // Con teselas de 1024 hay 8 por lado: un solo cuadro a lo ancho, y 36 teselas lo llenan justo.
    expect(aprovecha(1024, 'cuadro')).toBe(72 / 12);
  });
});

describe('los programas que hay', () => {
  it('son 123 y todos distintos', () => {
    expect(TODOS).toHaveLength(3 + 4 * 3 + 2 * 2 * 3 * 9);
    expect(new Set(TODOS.map(claveDe)).size).toBe(TODOS.length);
  });

  it('la clave solo mira los mandos que usa el programa', () => {
    expect(claveDe({ ...PROGRAMA, tesela: 64 })).toBe('cuentas float fma 1 memoria');
    expect(claveDe({ ...PROGRAMA, nombre: 'matriz-matriz', cuentas: 8, orden: 'cuadro' })).toBe(
      'matriz-matriz 16 cuadro',
    );
    expect(claveDe({ ...PROGRAMA, nombre: 'escalar', cuentas: 8 })).toBe('escalar');
  });
});
