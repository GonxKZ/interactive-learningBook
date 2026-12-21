import { describe, expect, it } from 'vitest';
import { cumple, DETECTORES } from './evidencia.ts';
import type { Detector, Expectativa, ResultadoDePaso } from './evidencia.ts';

const paso = (cambios: Partial<ResultadoDePaso> = {}): ResultadoDePaso => ({
  id: 'p',
  orden: './p',
  codigoDeSalida: 0,
  senal: null,
  salida: '',
  errores: '',
  ...cambios,
});
const bien = paso({ salida: 'hola\n2 2\n' });
const conAviso = paso({ errores: "warning: 'x' is used uninitialized" });
const fallo = paso({ codigoDeSalida: 1, errores: 'error: expected ;' });
const muerto = paso({ codigoDeSalida: null, senal: 'SIGSEGV' });

// Lo que escribe Valgrind 3.26 con «--leak-check=full» sobre tres programas compilados con GCC 15.2.
/** El programa termina con un bloque que todavía se puede alcanzar desde una variable global. */
const SIN_ERRORES = `==4842== Memcheck, a memory error detector
==4842== HEAP SUMMARY:
==4842==     in use at exit: 100 bytes in 1 blocks
==4842== 
==4842== LEAK SUMMARY:
==4842==    definitely lost: 0 bytes in 0 blocks
==4842==    indirectly lost: 0 bytes in 0 blocks
==4842==      possibly lost: 0 bytes in 0 blocks
==4842==    still reachable: 100 bytes in 1 blocks
==4842== 
==4842== ERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)`;
const FUGA = `==4842== Memcheck, a memory error detector
==4842== HEAP SUMMARY:
==4842==     in use at exit: 100 bytes in 1 blocks
==4842== 
==4842== 100 bytes in 1 blocks are definitely lost in loss record 1 of 1
==4842==    at 0x4850858: malloc (vg_replace_malloc.c:447)
==4842==    by 0x400117E: main (fuga.c:3)
==4842== 
==4842== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)`;
const LECTURA_INVALIDA = `==4842== Memcheck, a memory error detector
==4842== Invalid read of size 4
==4842==    at 0x40011B7: main (uaf.c:3)
==4842==  Address 0x4aa4044 is 4 bytes inside a block of size 16 free'd
==4842== 
==4842== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)`;

describe('¿ha ocurrido lo que el autor esperaba?', () => {
  const casos: readonly (readonly [
    string,
    Expectativa,
    readonly ResultadoDePaso[],
    readonly ResultadoDePaso[],
  ])[] = [
    ['éxito sin más', { clase: 'exito' }, [bien, conAviso], [fallo, muerto]],
    ['éxito con un texto', { clase: 'exito', salida: { contiene: '2 2' } }, [bien], [paso(), fallo]],
    [
      'éxito con un patrón, línea a línea',
      { clase: 'exito', salida: { patron: String.raw`^\d \d$` } },
      [bien],
      [paso({ salida: 'son 2 2 en total' }), paso({ codigoDeSalida: 1, salida: '2 2' })],
    ],
    [
      'un aviso',
      { clase: 'avisa', diagnostico: 'uninitialized' },
      [conAviso, paso({ salida: 'note: uninitialized' })],
      [bien, paso({ codigoDeSalida: 1, errores: 'uninitialized' })],
    ],
    [
      'no compila',
      { clase: 'no-compila', diagnostico: 'expected ;' },
      [fallo, paso({ codigoDeSalida: 1, salida: 'expected ;' })],
      [
        paso({ errores: 'expected ;' }),
        paso({ codigoDeSalida: 1, errores: 'otra cosa' }),
        paso({ codigoDeSalida: null, senal: 'SIGSEGV', errores: 'expected ;' }),
      ],
    ],
    [
      'no enlaza',
      { clase: 'no-enlaza', diagnostico: 'undefined reference' },
      [paso({ codigoDeSalida: 1, errores: 'undefined reference to `f`' })],
      [paso({ errores: 'undefined reference' }), fallo],
    ],
    ['un código de salida', { clase: 'termina-con', codigo: 1 }, [fallo], [bien, muerto]],
    [
      'un código y una salida',
      { clase: 'termina-con', codigo: 3, salida: { contiene: 'tres' } },
      [paso({ codigoDeSalida: 3, salida: 'tres' })],
      [paso({ codigoDeSalida: 3 }), paso({ salida: 'tres' })],
    ],
    [
      'una señal',
      { clase: 'muere-por', senal: 'SIGSEGV' },
      [muerto],
      [bien, paso({ codigoDeSalida: null, senal: 'SIGABRT' })],
    ],
    [
      'una herramienta, aunque el programa siga adelante',
      { clase: 'detectado-por', herramienta: 'valgrind', aviso: 'Invalid read' },
      [
        paso({ errores: LECTURA_INVALIDA }),
        paso({ codigoDeSalida: 1, errores: LECTURA_INVALIDA }),
        paso({ codigoDeSalida: null, senal: 'SIGSEGV', errores: LECTURA_INVALIDA }),
      ],
      [bien, fallo, paso({ errores: SIN_ERRORES })],
    ],
  ];

  it.each(casos)('%s', (_, expectativa, conformes, disconformes) => {
    for (const resultado of conformes) expect(cumple(expectativa, resultado)).toBe(true);
    for (const resultado of disconformes) expect(cumple(expectativa, resultado)).toBe(false);
  });

  describe('un texto esperado tiene que aparecer entero', () => {
    const escribe = (contiene: string, salida: string) =>
      cumple({ clase: 'exito', salida: { contiene } }, paso({ salida }));

    it.each([
      ['intentos 2', 'saldo 70, intentos 2'],
      ['intentos 2', 'intentos 29\nintentos 2\n'],
      ['2', 'son 2.'],
      ['2', '(2)'],
      ['2', 'a, b, 2, c'],
      ['a = 1', 'a = 1; b = 2'],
      ['dentro: x = 2\nfuera:  x = 1', 'dentro: x = 2\nfuera:  x = 1\n'],
      ['= 3', 'x= 3'],
      ['x =', 'x =3'],
      ['¿misma? sí', '¿misma? sí'],
    ])('«%s» está en «%s»', (contiene, salida) => {
      expect(escribe(contiene, salida)).toBe(true);
    });

    it.each([
      // Otro número, que empieza o acaba igual.
      ['intentos 2', 'saldo 70, intentos 29'],
      ['2 intentos', '12 intentos'],
      ['intentos 2', 'intentos 2.5'],
      ['intentos 2', 'intentos 2,5'],
      ['5 intentos', '2.5 intentos'],
      ['5 intentos', '2,5 intentos'],
      ['2', '-2'],
      // Otra palabra.
      ['copia', 'copiado'],
      ['movido', 'removido'],
      ['b2', 'ab2'],
      ['año', 'años'],
      ['x', 'x_1'],
      ['x', '_x'],
      ['2', 'x2'],
    ])('«%s» no está en «%s»', (contiene, salida) => {
      expect(escribe(contiene, salida)).toBe(false);
    });
  });

  describe('lo que cuenta es el informe de la herramienta, no lo que escriba el programa', () => {
    const informes = [
      [
        'address',
        '==4831==ERROR: AddressSanitizer: heap-use-after-free on address 0x7b',
        'heap-use-after-free',
      ],
      ['leak', '==4832==ERROR: LeakSanitizer: detected memory leaks', 'detected memory leaks'],
      ['memory', '==4840==WARNING: MemorySanitizer: use-of-uninitialized-value', 'uninitialized-value'],
      ['thread', 'WARNING: ThreadSanitizer: data race (pid=4833)', 'data race'],
      ['undefined', 'ub.c:3:65: runtime error: signed integer overflow: 1 + 1', 'signed integer overflow'],
      ['valgrind', LECTURA_INVALIDA, 'Invalid read'],
      ['miri', 'error: Undefined Behavior: using uninitialized data', 'uninitialized data'],
    ] as const;

    it.each(informes)('%s', (herramienta, informe, aviso) => {
      const detectado: Expectativa = { clase: 'detectado-por', herramienta, aviso };
      expect(cumple(detectado, paso({ errores: `una línea del programa\n${informe}\n` }))).toBe(true);
      expect(cumple(detectado, paso({ salida: informe }))).toBe(false);
      expect(cumple(detectado, paso({ errores: `este programa enseña qué es: ${aviso}` }))).toBe(false);
      for (const [otra] of informes.filter(([nombre]) => nombre !== herramienta)) {
        expect(cumple({ ...detectado, herramienta: otra }, paso({ errores: informe }))).toBe(false);
      }
    });

    it('Valgrind nombra las fugas aunque no haya ninguna, y eso no es detectarlas', () => {
      for (const aviso of ['definitely lost', 'HEAP SUMMARY', 'ERROR SUMMARY']) {
        const detectado: Expectativa = { clase: 'detectado-por', herramienta: 'valgrind', aviso };
        expect(cumple(detectado, paso({ errores: SIN_ERRORES }))).toBe(false);
        expect(cumple(detectado, paso({ errores: FUGA }))).toBe(true);
      }
    });
  });

  describe('y lo reconoce tal como queda guardado, ya limpio', () => {
    // Salidas reales de cada herramienta, pasadas por la misma limpieza que «pnpm ejemplos»: ya no
    // llevan el número de proceso ni las direcciones. Valgrind, sin «-q», que le quita el resumen. Miri
    // no estaba instalado al capturarlas.
    const guardados: Readonly<Record<Detector, readonly [informe: string, aviso: string]>> = {
      address: [
        '=================================================================\n' +
          '==‹pid›==ERROR: AddressSanitizer: heap-use-after-free on address ‹A› at pc ‹B› bp ‹C› sp ‹C-0x10›\n' +
          'READ of size 4 at ‹A› thread T0\n' +
          '    #0 ‹B-0x1› in main asan.c:5',
        'heap-use-after-free',
      ],
      undefined: [
        "ubsan.c:6:3: runtime error: signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'",
        'signed integer overflow',
      ],
      thread: [
        '==================\nWARNING: ThreadSanitizer: data race (pid=‹pid›)\n  Read of size 4 at ‹A› by thread T2:',
        'data race',
      ],
      memory: [
        '==‹pid›==WARNING: MemorySanitizer: use-of-uninitialized-value\n    #0 ‹A› in main msan.c:6:7',
        'use-of-uninitialized-value',
      ],
      leak: [
        '\n=================================================================\n==‹pid›==ERROR: LeakSanitizer: detected memory leaks',
        'detected memory leaks',
      ],
      valgrind: [
        '==‹pid›== Invalid read of size 4\n' +
          '==‹pid›==    at ‹A›: main (valgrind.c:4)\n' +
          "==‹pid›==  Address ‹B› is 0 bytes after a block of size 16 alloc'd\n" +
          '==‹pid›==    at ‹C›: malloc (vg_replace_malloc.c:447)\n' +
          '==‹pid›==    by ‹A-0x9›: main (valgrind.c:3)\n' +
          '==‹pid›== \n' +
          '==‹pid›== For lists of detected and suppressed errors, rerun with: -s\n' +
          '==‹pid›== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)',
        'Invalid read of size 4',
      ],
      miri: ['error: Undefined Behavior: using uninitialized data', 'uninitialized data'],
    };

    it.each(DETECTORES)('%s', (herramienta) => {
      const [informe, aviso] = guardados[herramienta];
      expect(cumple({ clase: 'detectado-por', herramienta, aviso }, paso({ errores: informe }))).toBe(true);
    });
  });
});
