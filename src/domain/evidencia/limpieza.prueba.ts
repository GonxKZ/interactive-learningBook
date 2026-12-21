import { describe, expect, it } from 'vitest';
import { limpiarEscrito } from './limpieza.ts';
import type { MaquinaDeEjecucion } from './limpieza.ts';

const maquina: MaquinaDeEjecucion = {
  carpeta: '/tmp/ejemplo',
  casas: ['/home/runner', '/tmp/casa'],
  usuario: 'runner',
  nombre: 'portatil-7',
};
const salida = (texto: string): string => limpiarEscrito({ salida: texto, errores: '' }, maquina).salida;
const errores = (texto: string): string => limpiarEscrito({ salida: '', errores: texto }, maquina).errores;

describe('lo que delata la máquina se quita de lo que se guarda', () => {
  it('la carpeta del ejemplo desaparece de las rutas, también en las direcciones de Node', () => {
    expect(errores('    #0 0x59e9b5c14c05 in main /tmp/ejemplo/colgante.c:10:20')).toBe(
      '    #0 0x59e9b5c14c05 in main colgante.c:10:20',
    );
    expect(errores('    #3 0x59e9b5b2b364 in _start (/tmp/ejemplo/c+0x2c364)')).toBe(
      '    #3 0x59e9b5b2b364 in _start (c+0x2c364)',
    );
    expect(errores('    at Object.<anonymous> (file:///tmp/ejemplo/n.ts:3:7)')).toBe(
      '    at Object.<anonymous> (n.ts:3:7)',
    );
    expect(errores('/tmp/ejemplo/p.py:5: SyntaxWarning: "is" with \'int\' literal')).toBe(
      'p.py:5: SyntaxWarning: "is" with \'int\' literal',
    );
  });

  it('la carpeta sola es el directorio actual, y un nombre que solo empieza igual no se toca', () => {
    expect(salida('/tmp/ejemplo\n')).toBe('.\n');
    expect(salida('estoy en /tmp/ejemplo, ¿y tú?')).toBe('estoy en ., ¿y tú?');
    expect(salida('/tmp/ejemplos/otro y /tmp/ejemplo2')).toBe('/tmp/ejemplos/otro y /tmp/ejemplo2');
  });

  it('las carpetas personales, también la del aislamiento, se escriben con ~', () => {
    expect(errores('/home/runner/.rustup/toolchains/stable/lib/rustlib')).toBe(
      '~/.rustup/toolchains/stable/lib/rustlib',
    );
    expect(salida('HOME=/tmp/casa\n')).toBe('HOME=~\n');
  });

  it('los archivos temporales de las herramientas reciben un número por orden de aparición', () => {
    expect(
      errores(
        "ld: /tmp/cc0Xunv6.o:(.data+0x0): multiple definition of `saldo'; /tmp/cczJTRm8.o:(.data+0x0): first defined here",
      ),
    ).toBe(
      "ld: ‹temporal 1›.o:(.data+0x0): multiple definition of `saldo'; ‹temporal 2›.o:(.data+0x0): first defined here",
    );
    expect(errores('/tmp/ccQ1w2E3.s y /tmp/ccR4t5Y6.s, otra vez /tmp/ccQ1w2E3.s')).toBe(
      '‹temporal 1›.s y ‹temporal 2›.s, otra vez ‹temporal 1›.s',
    );
    expect(errores("ld: /tmp/banco-4a6e4f.o: in function `main'")).toBe(
      "ld: ‹temporal 1›.o: in function `main'",
    );
    expect(errores('/tmp/rustcNxlZei/symbols.o')).toBe('‹temporal 1›.o');
    expect(errores('falta /tmp/tmpxft_00001a2b_00000000-6_k.cudafe1.cpp')).toBe('falta ‹temporal 1›.cpp');
    expect(errores('/tmp/tmpk3j_x9a2')).toBe('‹temporal 1›');
  });

  it('un archivo de /tmp con nombre corriente lo ha elegido el programa y se deja', () => {
    expect(salida('escribo en /tmp/datos.txt y en /tmp/cc.o')).toBe(
      'escribo en /tmp/datos.txt y en /tmp/cc.o',
    );
  });

  it('un mismo temporal tiene el mismo número en la salida y en los errores', () => {
    expect(
      limpiarEscrito({ salida: '/tmp/ccAAAAAA.o', errores: '/tmp/ccBBBBBB.o /tmp/ccAAAAAA.o' }, maquina),
    ).toEqual({
      salida: '‹temporal 1›.o',
      errores: '‹temporal 2›.o ‹temporal 1›.o',
    });
  });

  it('el nombre de la persona y el de la máquina, solo como palabras sueltas', () => {
    expect(salida('runner runner frontrunner Runner')).toBe('‹usuario› ‹usuario› frontrunner Runner');
    expect(salida('conectado a portatil-7.')).toBe('conectado a ‹máquina›.');
    expect(salida('portatil-7.local y portatil-70')).toBe('‹máquina›.local y portatil-70');
  });

  it('los números de proceso y de hilo que escriben los detectores y los lenguajes', () => {
    expect(errores('==2==ERROR: AddressSanitizer: heap-use-after-free')).toBe(
      '==‹pid›==ERROR: AddressSanitizer: heap-use-after-free',
    );
    expect(errores('==31337== Invalid write of size 4')).toBe('==‹pid›== Invalid write of size 4');
    expect(errores('WARNING: ThreadSanitizer: data race (pid=2)')).toBe(
      'WARNING: ThreadSanitizer: data race (pid=‹pid›)',
    );
    expect(errores('  Thread T2 (tid=10, running) created by main thread at:')).toBe(
      '  Thread T2 (tid=‹tid›, running) created by main thread at:',
    );
    expect(errores("thread 'main' (2) panicked at r.rs:1:89:")).toBe(
      "thread 'main' (‹tid›) panicked at r.rs:1:89:",
    );
    expect(errores('bash: line 1:    37 Segmentation fault      ./c')).toBe(
      'bash: line 1: ‹pid› Segmentation fault ./c',
    );
    expect(errores('# An error report file is saved as: /tmp/ejemplo/hs_err_pid1234.log')).toBe(
      '# An error report file is saved as: hs_err_pid‹pid›.log',
    );
    expect(errores('[Inferior 1 (process 4242) exited normally]')).toBe(
      '[Inferior 1 (process ‹pid›) exited normally]',
    );
  });

  it('el aviso de bash cuando una señal mata una orden no depende de la máquina', () => {
    expect(errores('bash: line 1:     9 Segmentation fault         (core dumped) ./a s')).toBe(
      'bash: line 1: ‹pid› Segmentation fault ./a s',
    );
    expect(errores('bash: line 3:  4321 Aborted                 ./b')).toBe(
      'bash: line 3: ‹pid› Aborted ./b',
    );
  });

  it('un número que no es un proceso se queda como está', () => {
    expect(salida('==2== es una línea del programa\nlinea 1: 37 manzanas')).toBe(
      '==2== es una línea del programa\nlinea 1: 37 manzanas',
    );
  });

  it('quita los colores de la terminal', () => {
    expect(errores('\u001b[01;31m\u001b[Kerror:\u001b[m\u001b[K expected ‘;’')).toBe('error: expected ‘;’');
    expect(errores('\u001b]8;;https://gcc.gnu.org/wiki\u0007enlace\u001b]8;;\u0007')).toBe('enlace');
  });
});
