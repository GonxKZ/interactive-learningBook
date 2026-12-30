import { describe, expect, it } from 'vitest';
import { leerAvisos, leerInforme } from './oraculo.ts';

// Fragmentos de informes reales de GCC 15.2 y Clang 21.1, con la carpeta cambiada por /tmp/t.
describe('la lectura de los informes de los detectores', () => {
  it('reconoce los errores de UndefinedBehaviorSanitizer y su línea', () => {
    const informe = (mensaje: string) =>
      leerInforme(`/tmp/t/7/programa.c:25:22: runtime error: ${mensaje}\n`, 'programa.c');
    expect(informe("signed integer overflow: 6 * 2147483647 cannot be represented in type 'int'")).toEqual({
      informe: 'overflow',
      linea: 25,
      fuga: null,
    });
    expect(informe('division by zero').informe).toBe('div-zero');
    expect(informe("division of -2147483648 by -1 cannot be represented in type 'int'").informe).toBe(
      'div-overflow',
    );
    expect(informe("load of null pointer of type 'int'").informe).toBe('null');
    expect(informe('shift exponent 40 is too large').informe).toBe('otro');
    expect(
      leerInforme('/tmp/t/arnes.c:2:1: runtime error: division by zero\n', 'programa.c').linea,
    ).toBeNull();
  });

  it('toma la línea del primer marco del programa en los informes de AddressSanitizer', () => {
    const informe = [
      '==1==ERROR: AddressSanitizer: attempting double-free on 0x502000000010 in thread T0:',
      '    #0 0x7f in free ../../../../src/libsanitizer/asan/asan_malloc_linux.cpp:52',
      '    #1 0x55 in main /tmp/t/3/programa.c:12',
      'freed by thread T0 here:',
      '    #1 0x55 in main /tmp/t/3/programa.c:11',
      'SUMMARY: AddressSanitizer: double-free /tmp/t/3/programa.c:12 in main',
    ].join('\n');
    expect(leerInforme(informe, 'programa.c')).toEqual({ informe: 'double-free', linea: 12, fuga: null });
  });

  it('distingue las clases de error de memoria', () => {
    const clase = (cabecera: string) =>
      leerInforme(`==1==${cabecera}\n    #0 0x55 in main /tmp/t/1/programa.cpp:9:20\n`, 'programa.cpp');
    expect(clase('ERROR: AddressSanitizer: heap-use-after-free on address 0x5')).toEqual({
      informe: 'heap-use-after-free',
      linea: 9,
      fuga: null,
    });
    expect(clase('ERROR: AddressSanitizer: stack-use-after-return on address 0x7').informe).toBe(
      'stack-use-after-return',
    );
    expect(clase('ERROR: AddressSanitizer: stack-use-after-scope on address 0x7').informe).toBe(
      'stack-use-after-scope',
    );
    expect(
      clase('ERROR: AddressSanitizer: attempting free on address which was not malloc()-ed: 0x7').informe,
    ).toBe('bad-free');
    expect(clase('ERROR: AddressSanitizer: SEGV on unknown address 0x000000000000').informe).toBe('segv');
    expect(clase('WARNING: MemorySanitizer: use-of-uninitialized-value').informe).toBe('uninit');
    expect(clase('ERROR: AddressSanitizer: stack-buffer-overflow on address 0x7').informe).toBe('otro');
  });

  it('cuenta las fugas que resume LeakSanitizer', () => {
    const informe = [
      '==1==ERROR: LeakSanitizer: detected memory leaks',
      'Direct leak of 4 byte(s) in 1 object(s) allocated from:',
      '    #1 0x55 in uno() /tmp/t/2/programa.cpp:8',
      'SUMMARY: AddressSanitizer: 8 byte(s) leaked in 2 allocation(s).',
    ].join('\n');
    expect(leerInforme(informe, 'programa.cpp')).toEqual({
      informe: null,
      linea: null,
      fuga: { bytes: 8, bloques: 2 },
    });
    expect(leerInforme('', 'programa.c')).toEqual({ informe: null, linea: null, fuga: null });
  });

  it('lee los avisos del compilador sobre el programa', () => {
    const mensajes = [
      "/tmp/t/1/programa.cpp:25:22: warning: integer overflow in expression of type 'int' results in '-6' [-Woverflow]",
      "/tmp/t/1/programa.cpp:30:5: warning: overflow in expression; result is -6 with type 'int' [-Winteger-overflow]",
      '/tmp/t/1/arnes.cpp:2:1: warning: algo [-Wotro]',
      '/tmp/t/1/programa.cpp:31:5: note: una nota [-Wnada]',
    ].join('\n');
    expect(leerAvisos(mensajes, 'programa.cpp')).toEqual([
      [25, '-Woverflow'],
      [30, '-Winteger-overflow'],
    ]);
  });
});
