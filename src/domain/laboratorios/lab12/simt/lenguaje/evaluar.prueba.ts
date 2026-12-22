import { describe, expect, it } from 'vitest';
import { analizar } from './analizar.ts';
import type { Expresion } from './arbol.ts';
import { evaluar, leeDeLaGlobal, operar } from './evaluar.ts';
import type { Entorno } from './evaluar.ts';

function expresion(texto: string): Expresion {
  const analisis = analizar(
    `__global__ void f(int *a, int n) { __shared__ int m[4]; int y = 6; int x = ${texto}; }`,
  );
  const sentencia = analisis.ok ? analisis.kernel.cuerpo[1] : undefined;
  if (sentencia?.tipo !== 'asignar') throw new Error(JSON.stringify(analisis));
  return sentencia.valor;
}

/** Evalúa con `a` = [10, 20, 30], `m` a cero, `n` = 7 e `y` = 6. Devuelve el valor y cómo queda `a`. */
function calcular(texto: string): { valor: number; a: number[]; leidos: number[] } {
  const memoria = { global: [10, 20, 30], compartida: [0, 0, 0, 0] };
  const leidos: number[] = [];
  const entorno: Entorno = {
    variables: [6],
    parametros: [7],
    indices: { 'threadIdx.x': 3, 'blockIdx.x': 2, 'blockDim.x': 64, 'gridDim.x': 5 },
    leer: ({ espacio }, posicion) => {
      leidos.push(posicion);
      return memoria[espacio][posicion] ?? Number.NaN;
    },
    cambiar: ({ espacio }, posicion, nuevo) => {
      const antes = memoria[espacio][posicion] ?? Number.NaN;
      memoria[espacio][posicion] = nuevo(antes);
      return antes;
    },
  };
  return { valor: evaluar(expresion(texto), entorno), a: memoria.global, leidos };
}

const MINIMO = -2_147_483_648;
const MAXIMO = 2_147_483_647;

describe('las cuentas con `int`', () => {
  it('se salen por arriba y por abajo como en la GPU', () => {
    expect(operar('+', MAXIMO, 1)).toBe(MINIMO);
    expect(operar('-', MINIMO, 1)).toBe(MAXIMO);
    expect(operar('*', 65_536, 65_536)).toBe(0);
    expect(operar('*', 123_456_789, 987_654_321)).toBe(-67_153_019);
    expect(operar('<<', 1, 31)).toBe(MINIMO);
    expect(calcular(`-${MAXIMO} - 1`).valor).toBe(MINIMO);
  });

  it('la división corta hacia cero, y el resto lleva el signo de lo dividido', () => {
    expect([operar('/', 7, 2), operar('/', -7, 2), operar('%', -7, 2), operar('%', 7, -2)]).toEqual([
      3, -3, -1, 1,
    ]);
    expect(Object.is(operar('%', -4, 2), 0)).toBe(true);
    expect(() => operar('/', 1, 0)).toThrow('divide entre cero');
    expect(() => operar('%', 1, 0)).toThrow('divide entre cero');
  });

  it('desplaza con signo, y no más de 31 bits', () => {
    expect([operar('<<', 3, 2), operar('>>', -8, 1), operar('>>', 8, 0)]).toEqual([12, -4, 8]);
    expect(() => operar('<<', 1, 32)).toThrow('desplaza un `int` 32 bits');
    expect(() => operar('>>', 1, -1)).toThrow('desplaza un `int` -1 bits');
  });

  it('compara y opera bit a bit', () => {
    expect([operar('&', 6, 3), operar('|', 6, 3), operar('^', 6, 3)]).toEqual([2, 7, 5]);
    const comparar = (una: number, otra: number): string =>
      (['<', '<=', '>', '>=', '==', '!='] as const).map((operador) => operar(operador, una, otra)).join('');
    expect([comparar(1, 2), comparar(2, 2), comparar(3, 2)]).toEqual(['110001', '010110', '001101']);
    expect([operar('&&', 2, 0), operar('&&', 2, 3), operar('||', 0, 0), operar('||', 0, 3)]).toEqual([
      0, 1, 0, 1,
    ]);
    expect([operar('&&', 0, 2), operar('||', 3, 0)]).toEqual([0, 1]);
  });
});

describe('evaluar', () => {
  it('conoce variables, parámetros, índices y funciones', () => {
    expect(calcular('y * 10 + n').valor).toBe(67);
    expect(calcular('blockIdx.x * blockDim.x + threadIdx.x - gridDim.x').valor).toBe(126);
    expect(calcular('min(y, n) * 100 + max(y, n) * 10 + abs(-4)').valor).toBe(674);
    expect([calcular('!y').valor, calcular('!0').valor, calcular('~5').valor, calcular('-y').valor]).toEqual([
      0, 1, -6, -6,
    ]);
    expect(calcular('a[1] + a[a[0] - 8]').valor).toBe(50);
  });

  it('solo calcula lo que hace falta', () => {
    expect(calcular('0 && a[0]')).toMatchObject({ valor: 0, leidos: [] });
    expect(calcular('3 || a[0]')).toMatchObject({ valor: 1, leidos: [] });
    expect(calcular('5 && a[0]')).toMatchObject({ valor: 1, leidos: [0] });
    expect(calcular('0 || a[1] - 20')).toMatchObject({ valor: 0, leidos: [1] });
    expect(calcular('y ? a[1] : a[2]')).toMatchObject({ valor: 20, leidos: [1] });
    expect(calcular('y - 6 ? a[1] : a[2]')).toMatchObject({ valor: 30, leidos: [2] });
  });

  it.each([
    ['atomicAdd(&a[1], 5)', 25],
    ['atomicSub(&a[1], 5)', 15],
    ['atomicMin(&a[1], 5)', 5],
    ['atomicMin(&a[1], 50)', 20],
    ['atomicMax(&a[1], 50)', 50],
    ['atomicMax(&a[1], 5)', 20],
    ['atomicExch(&a[1], 8)', 8],
    ['atomicCAS(&a[1], 20, 9)', 9],
    ['atomicCAS(&a[1], 21, 9)', 20],
  ])('%s devuelve lo que había y deja %i', (texto, queda) => {
    expect(calcular(texto)).toMatchObject({ valor: 20, a: [10, queda, 30] });
  });

  it('sabe qué expresiones esperan a la memoria global', () => {
    const leen = [
      'a[0]',
      '-a[0]',
      '1 + a[0]',
      'a[0] + 1',
      'y ? 1 : a[0]',
      'a[0] ? 1 : 2',
      'min(1, a[0])',
      'm[a[0]]',
      'atomicAdd(&a[0], 1)',
      'atomicAdd(&m[0], a[0])',
    ];
    for (const texto of leen) expect(leeDeLaGlobal(expresion(texto)), texto).toBe(true);
    const noLeen = [
      '1',
      'y',
      'n',
      'threadIdx.x',
      'm[y]',
      '-y',
      'y + n',
      'y ? 1 : n',
      'min(1, n)',
      'atomicAdd(&m[0], 1)',
    ];
    for (const texto of noLeen) expect(leeDeLaGlobal(expresion(texto)), texto).toBe(false);
  });
});
