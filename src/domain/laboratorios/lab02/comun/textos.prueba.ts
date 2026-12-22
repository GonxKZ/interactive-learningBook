import { describe, expect, it } from 'vitest';
import { contar, contarParada, hexadecimal, listar } from './textos.ts';

describe('los números', () => {
  it('una dirección se escribe sin ceros delante y nunca sale negativa', () => {
    expect([0, 0x2000, -4].map(hexadecimal)).toEqual(['0x0', '0x2000', '0xfffffffc']);
  });

  it('uno va en singular y los demás en plural', () => {
    expect([0, 1, 2].map((cuantos) => contar(cuantos, 'ciclo', 'ciclos'))).toEqual([
      '0 ciclos',
      '1 ciclo',
      '2 ciclos',
    ]);
  });

  it('una lista acaba con «y»', () => {
    expect([[], ['a'], ['a', 'b'], ['a', 'b', 'c']].map(listar)).toEqual(['', 'a', 'a y b', 'a, b y c']);
  });
});

describe('cómo se detiene un programa', () => {
  it.each([
    ['fin', 'El programa ha terminado'],
    ['fuera-del-codigo', 'El programa manda buscar donde no hay código, en 0x2002'],
    [
      'salto-desalineado',
      'La instrucción de 0x1004 salta a una dirección que no es múltiplo de 4, 0x2002, y el programa se detiene',
    ],
    [
      'carga-desalineada',
      'La instrucción de 0x1004 lee en una dirección que no es múltiplo de su tamaño, 0x2002, y el programa se detiene',
    ],
    [
      'carga-fuera-de-memoria',
      'La instrucción de 0x1004 lee fuera de la memoria de datos, 0x2002, y el programa se detiene',
    ],
    [
      'almacenamiento-desalineado',
      'La instrucción de 0x1004 escribe en una dirección que no es múltiplo de su tamaño, 0x2002, y el programa se detiene',
    ],
    [
      'almacenamiento-fuera-de-memoria',
      'La instrucción de 0x1004 escribe fuera de la memoria de datos, 0x2002, y el programa se detiene',
    ],
  ] as const)('%s', (causa, texto) => {
    expect(contarParada({ causa, pc: 0x1004, direccion: 0x2002 })).toBe(texto);
  });
});
