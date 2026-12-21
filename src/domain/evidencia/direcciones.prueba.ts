import { describe, expect, it } from 'vitest';
import { direccionesAbsolutas, sustituirDirecciones } from './direcciones.ts';
import type { Escrito } from './limpieza.ts';

const errores = (texto: string): Escrito => ({ salida: '', errores: texto });
const salida = (texto: string): Escrito => ({ salida: texto, errores: '' });

describe('las direcciones de memoria cambian en cada ejecución y se guardan con nombre', () => {
  it('un informe de AddressSanitizer queda igual en dos ejecuciones y conserva las distancias', () => {
    const informe = (base: string, pila: string): string =>
      [
        `==‹pid›==ERROR: AddressSanitizer: heap-use-after-free on address 0x${base}020 at pc 0x${pila}c05`,
        `    #0 0x${pila}c05 in main colgante.c:10:20`,
        `    #1 0x${pila}364 in _start (c+0x2c364)`,
        `0x${base}020 is located 0 bytes inside of 4-byte region [0x${base}020,0x${base}024)`,
      ].join('\n');
    const [una, otra] = sustituirDirecciones(
      errores(informe('7ac10e100', '59e9b5c14')),
      errores(informe('7b02aa300', '5d17c0e81')),
    );
    expect(una).toEqual(otra);
    expect(una.errores).toBe(
      [
        '==‹pid›==ERROR: AddressSanitizer: heap-use-after-free on address ‹A› at pc ‹B›',
        '    #0 ‹B› in main colgante.c:10:20',
        '    #1 ‹B-0x8a1› in _start (c+0x2c364)',
        '‹A› is located 0 bytes inside of 4-byte region [‹A›,‹A+0x4›)',
      ].join('\n'),
    );
  });

  it('la misma dirección se llama igual escrita en decimal, como el id() de Python', () => {
    const [una, otra] = sustituirDirecciones(
      salida('<object object at 0x729b15b1d550>\n126010409473360\n'),
      salida('<object object at 0x7f00aa001230>\n139640828858928\n'),
    );
    expect(una.salida).toBe('<object object at ‹A›>\n‹A›\n');
    expect(otra.salida).toBe('<object object at ‹A›>\n‹A›\n');
  });

  it('el puntero nulo, los desplazamientos y los números que no cambian se quedan', () => {
    const texto = 'p = 0x0, en (c+0x2c364) y [rbp-0x8]; 15! = 1307674368000; 2^40 = 1099511627776';
    const [una, otra] = sustituirDirecciones(salida(texto), salida(texto));
    expect(una.salida).toBe(texto);
    expect(otra.salida).toBe(texto);
  });

  it('un número pequeño que cambia es un dato del programa, no una dirección', () => {
    const [una, otra] = sustituirDirecciones(salida('tardó 1234 ns'), salida('tardó 1301 ns'));
    expect(una.salida).toBe('tardó 1234 ns');
    expect(otra.salida).toBe('tardó 1301 ns');
  });

  it('en las líneas de Valgrind toda dirección cuenta, aunque sea baja', () => {
    const texto = [
      '==‹pid›== Invalid read of size 4',
      '==‹pid›==    at 0x109189: main (v.c:8)',
      "==‹pid›==  Address 0x4aa4040 is 0 bytes inside a block of size 4 free'd",
      '==‹pid›==    at 0x484A8C4: free (vg_replace_malloc.c:990)',
    ].join('\n');
    const [una] = sustituirDirecciones(errores(texto), errores(texto));
    expect(una.errores).toBe(
      [
        '==‹pid›== Invalid read of size 4',
        '==‹pid›==    at ‹A›: main (v.c:8)',
        "==‹pid›==  Address ‹B› is 0 bytes inside a block of size 4 free'd",
        '==‹pid›==    at ‹C›: free (vg_replace_malloc.c:990)',
      ].join('\n'),
    );
  });

  it('las direcciones sin 0x, como las de /proc/self/maps, se reconocen porque cambian', () => {
    const [una, otra] = sustituirDirecciones(
      salida('55d0c8a4e000-55d0c8a4f000 r--p 00000000 08:02 1234 ./mapa\n'),
      salida('5612ab03c000-5612ab03d000 r--p 00000000 08:02 1234 ./mapa\n'),
    );
    expect(una.salida).toBe('‹A›-‹A+0x1000› r--p 00000000 08:02 1234 ./mapa\n');
    expect(otra).toEqual(una);
  });

  it('solo se da una distancia si es la misma en las dos ejecuciones', () => {
    const [una, otra] = sustituirDirecciones(
      salida('p=0x7ffc00001000 q=0x7ffc00001010 r=0x7ffc00001040'),
      salida('p=0x7ffd00002000 q=0x7ffd00002010 r=0x7ffd00002080'),
    );
    expect(una.salida).toBe('p=‹A› q=‹A+0x10› r=‹B›');
    expect(otra.salida).toBe('p=‹A› q=‹A+0x10› r=‹B›');
  });

  it('la distancia se toma de la letra más cercana', () => {
    const [una] = sustituirDirecciones(
      salida('0x7ffc00001000 0x7ffc00019000 0x7ffc0000e000'),
      salida('0x7ffd00001000 0x7ffd00019000 0x7ffd0000e000'),
    );
    expect(una.salida).toBe('‹A› ‹B› ‹B-0xb000›');
  });

  it('lejos de toda dirección conocida empieza otra letra', () => {
    const [una] = sustituirDirecciones(
      salida('0x7ffc00001000 0x7ffc00101000'),
      salida('0x7ffd00001000 0x7ffd00101000'),
    );
    expect(una.salida).toBe('‹A› ‹B›');
  });

  it('la salida y los errores comparten los nombres', () => {
    const [una] = sustituirDirecciones(
      { salida: 'reservo 0x55d0c8a4e2a0\n', errores: 'libero 0x55d0c8a4e2a0\n' },
      { salida: 'reservo 0x5612ab03c2a0\n', errores: 'libero 0x5612ab03c2a0\n' },
    );
    expect(una).toEqual({ salida: 'reservo ‹A›\n', errores: 'libero ‹A›\n' });
  });

  it('las líneas que solo salen en una ejecución también pierden sus direcciones', () => {
    const [una, otra] = sustituirDirecciones(
      salida('hilo 1 en 0x7f0011223340\nfin\n'),
      salida('fin\nhilo 2 en 0x7f9988776650\n'),
    );
    expect(una.salida).toBe('hilo 1 en ‹A›\nfin\n');
    expect(otra.salida).toBe('fin\nhilo 2 en ‹A›\n');
  });

  it('pasadas veintiséis letras se sigue con dos', () => {
    const muchas = (base: number): string =>
      Array.from({ length: 28 }, (_, i) => `0x${(base + i * 0x100000).toString(16)}`).join(' ');
    const [una] = sustituirDirecciones(salida(muchas(0x7f0000000000)), salida(muchas(0x7e0000000000)));
    expect(una.salida.split(' ').slice(24)).toEqual(['‹Y›', '‹Z›', '‹AA›', '‹AB›']);
  });
});

describe('los bordes de lo que cuenta como dirección', () => {
  const enLaSalida = (texto: string): string => sustituirDirecciones(salida(texto), salida(texto))[0].salida;
  const enLosErrores = (texto: string): string =>
    sustituirDirecciones(errores(texto), errores(texto))[0].errores;

  it('un 0x desde 2^32 y por debajo de 2^47 es una dirección aunque no cambie', () => {
    expect(enLaSalida('p 0x100000000')).toBe('p ‹A›');
    expect(enLaSalida('p 0x7fffffffffff')).toBe('p ‹A›');
    expect(enLaSalida('p 0xffffffff')).toBe('p 0xffffffff');
    expect(enLaSalida('p 0x800000000000')).toBe('p 0x800000000000');
  });

  it('basta con que esté en ese margen en una de las dos ejecuciones', () => {
    const [una, otra] = sustituirDirecciones(salida('p 0x7ffd00001000'), salida('p 0x1000'));
    expect(una.salida).toBe('p ‹A›');
    expect(otra.salida).toBe('p ‹A›');
  });

  it('con un signo delante es una distancia, aunque cambie', () => {
    const [una, otra] = sustituirDirecciones(
      salida('base+0x7ffd00001000 base-0x7ffd00001000'),
      salida('base+0x7ffd00002000 base-0x7ffd00002000'),
    );
    expect(una.salida).toBe('base+0x7ffd00001000 base-0x7ffd00001000');
    expect(otra.salida).toBe('base+0x7ffd00002000 base-0x7ffd00002000');
  });

  it('en una línea de herramienta cuenta desde 0x10000, con el número de proceso limpio o sin limpiar', () => {
    expect(enLosErrores('==‹pid›==    at 0x10000: f')).toBe('==‹pid›==    at ‹A›: f');
    expect(enLosErrores('==‹pid›==    at 0xffff: f')).toBe('==‹pid›==    at 0xffff: f');
    expect(enLosErrores('==12345==    at 0x4001187: main')).toBe('==12345==    at ‹A›: main');
    expect(enLosErrores('dice ==1== 0x4001187')).toBe('dice ==1== 0x4001187');
  });

  it('en otra línea, un 0x por debajo de 2^32 solo es una dirección si cambia y pasa de 0x10000', () => {
    const [una, otra] = sustituirDirecciones(
      salida('pc 0x401000\nn 0xfff0'),
      salida('pc 0x402000\nn 0xfff1'),
    );
    expect(una.salida).toBe('pc ‹A›\nn 0xfff0');
    expect(otra.salida).toBe('pc ‹A›\nn 0xfff1');
    expect(enLaSalida('pc 0x401000')).toBe('pc 0x401000');
  });

  it('sin 0x hacen falta nueve caracteres con alguna cifra; lo demás es texto', () => {
    const [una] = sustituirDirecciones(
      salida('a 7ffd00001\nb deadbee1\nc abcdefabc'),
      salida('a 7ffd00002\nb deadbee2\nc fedcbafed'),
    );
    expect(una.salida).toBe('a ‹A›\nb deadbee1\nc abcdefabc');
  });

  it('la distancia a una letra llega hasta 0x10000, incluido', () => {
    const [cerca] = sustituirDirecciones(
      salida('0x7ffd00000000 0x7ffd00010000'),
      salida('0x7ffe00000000 0x7ffe00010000'),
    );
    expect(cerca.salida).toBe('‹A› ‹A+0x10000›');
    const [lejos] = sustituirDirecciones(
      salida('0x7ffd00000000 0x7ffd00010001'),
      salida('0x7ffe00000000 0x7ffe00010001'),
    );
    expect(lejos.salida).toBe('‹A› ‹B›');
  });

  it('de dos letras a mano, la más cercana', () => {
    const [una] = sustituirDirecciones(
      salida('0x7ffd00000000 0x7ffd00018000 0x7ffd00008000'),
      salida('0x7ffe00000000 0x7ffe00018000 0x7ffe00008000'),
    );
    expect(una.salida).toBe('‹A› ‹B› ‹A+0x8000›');
  });

  it('las líneas que se repiten se emparejan en orden', () => {
    const [una, otra] = sustituirDirecciones(
      salida('x 0x7ffd00001000\ny 1\nx 0x7ffd00003000'),
      salida('x 0x7ffe00001000\ny 1\nx 0x7ffe00003000'),
    );
    expect(una).toEqual(otra);
    expect(una.salida).toBe('x ‹A›\ny 1\nx ‹A+0x2000›');
  });

  it('una línea que falta en una ejecución no descoloca a las demás', () => {
    const [una, otra] = sustituirDirecciones(
      salida('a 0x7ffd00001000\nb 0x7ffd00005000'),
      salida('b 0x7ffe00005000'),
    );
    expect(una.salida.split('\n')[1]).toBe(otra.salida);
  });

  it('una línea que solo sale en una ejecución toma la letra más cercana de la suya', () => {
    const [primera] = sustituirDirecciones(
      salida('a 0x7ffd00001000\nsolo aquí 0x7ffd00001010'),
      salida('a 0x7ffe00001000'),
    );
    expect(primera.salida).toBe('a ‹A›\nsolo aquí ‹A+0x10›');
    const [, segunda] = sustituirDirecciones(
      salida('a 0x7ffd00001000'),
      salida('a 0x7ffe00001000\nsolo aquí 0x7ffe00001010\ny lejos 0x7ffe80000000'),
    );
    expect(segunda.salida).toBe('a ‹A›\nsolo aquí ‹A+0x10›\ny lejos ‹B›');
  });

  it('solo se reconocen sin comparar los 0x del margen que no son distancias', () => {
    expect(
      direccionesAbsolutas('a 0x7ffd00001000 b +0x7ffd00002000 c 0x10 d 140234567890123 e 7ffd00001234f'),
    ).toEqual(['0x7ffd00001000']);
  });
});
