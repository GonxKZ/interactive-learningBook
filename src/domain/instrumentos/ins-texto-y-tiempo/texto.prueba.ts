import { describe, expect, it } from 'vitest';
import {
  almacen,
  binaria,
  bloque,
  bytes,
  construir,
  contenido,
  convertir,
  declarar,
  destruir,
  devolver,
  direccion,
  entero,
  evaluar,
  funcion,
  imprimir,
  liberar,
  llamar,
  miembro,
  nombre,
  nulo,
  programa,
  reservar,
  reservarBytes,
  asignar,
  sinSigno,
  global,
} from './programa.ts';
import { escribir, textoPlano } from './texto.ts';

const generador = (lenguaje: 'c' | 'cpp') =>
  programa(lenguaje, [
    funcion(
      'azar',
      'int',
      [],
      [
        declarar('x', 'unsigned', entero(1), 'static'),
        asignar(
          'x',
          binaria(
            '%',
            binaria('+', binaria('*', nombre('x'), sinSigno(1103515245)), sinSigno(12345)),
            sinSigno(2147483648),
          ),
        ),
        devolver(convertir('int', binaria('/', nombre('x'), sinSigno(65536)))),
      ],
      { interna: true },
    ),
    funcion('main', 'int', [], [imprimir(llamar('azar')), imprimir(llamar('azar'))]),
  ]);

describe('el texto de un programa', () => {
  it('escribe en C el generador del capítulo, línea a línea', () => {
    expect(textoPlano(escribir(generador('c')))).toEqual([
      '#include <stdio.h>',
      '',
      'static int azar(void) {',
      '    static unsigned x = 1;',
      '    x = (x * 1103515245u + 12345u) % 2147483648u;',
      '    return (int)(x / 65536u);',
      '}',
      '',
      'int main(void) {',
      '    printf("%d\\n", azar());',
      '    printf("%d\\n", azar());',
      '}',
    ]);
  });

  it('escribe en C++ el mismo programa con sus cabeceras y su std::printf', () => {
    expect(textoPlano(escribir(generador('cpp')))).toEqual([
      '#include <cstdio>',
      '',
      'static int azar() {',
      '    static unsigned x = 1;',
      '    x = (x * 1103515245u + 12345u) % 2147483648u;',
      '    return (int)(x / 65536u);',
      '}',
      '',
      'int main() {',
      '    std::printf("%d\\n", azar());',
      '    std::printf("%d\\n", azar());',
      '}',
    ]);
  });

  it('sabe en qué línea está cada sentencia, cada cabecera y cada llave de cierre', () => {
    const texto = escribir(generador('c'));
    expect(texto.sentencias['azar/0']).toBe(4);
    expect(texto.sentencias['azar/2']).toBe(6);
    expect(texto.sentencias['main/1']).toBe(11);
    expect(texto.bloques['azar']).toEqual({ apertura: 3, cierre: 7 });
    expect(texto.bloques['main']).toEqual({ apertura: 9, cierre: 12 });
    expect(texto.ultima).toBe(12);
  });

  it('marca cada aparición de un nombre con su sentencia, su orden y su columna', () => {
    const texto = escribir(generador('c'));
    const enLaAsignacion = texto.ocurrencias.filter((o) => o.sentencia === 'azar/1');
    expect(enLaAsignacion.map((o) => [o.clave, o.columna, o.declara])).toEqual([
      ['azar/1#0', 4, false],
      ['azar/1#1', 9, false],
    ]);
    const declarador = texto.ocurrencias.find((o) => o.clave === 'azar/0#0');
    expect(declarador).toMatchObject({ nombre: 'x', linea: 4, columna: 20, declara: true });
    expect(texto.declaradores['azar/0']).toEqual({ linea: 4, columna: 21 });
  });

  it('separa cada línea en trozos que se pueden colorear y señalar', () => {
    const linea = escribir(generador('c')).lineas[3];
    expect(linea?.fragmentos.map((f) => [f.texto, f.clase])).toEqual([
      ['    ', 'codigo'],
      ['static', 'clave'],
      [' ', 'codigo'],
      ['unsigned', 'clave'],
      [' ', 'codigo'],
      ['x', 'nombre'],
      [' = ', 'codigo'],
      ['1', 'numero'],
      [';', 'codigo'],
    ]);
  });

  it('pone paréntesis solo donde el orden de las operaciones los pide', () => {
    const texto = escribir(
      programa('c', [
        funcion(
          'main',
          'int',
          [],
          [
            declarar('a', 'int', binaria('-', entero(1), binaria('-', entero(2), entero(3)))),
            declarar('b', 'int', binaria('-', binaria('-', entero(1), entero(2)), entero(3))),
            declarar(
              'c',
              'int',
              binaria('*', binaria('+', entero(1), entero(2)), binaria('/', entero(3), entero(4))),
            ),
            declarar('d', 'int', binaria('%', entero(7), binaria('*', entero(2), entero(3)))),
          ],
        ),
      ]),
    );
    expect(textoPlano(texto).slice(3, 7)).toEqual([
      '    int a = 1 - (2 - 3);',
      '    int b = 1 - 2 - 3;',
      '    int c = (1 + 2) * (3 / 4);',
      '    int d = 7 % (2 * 3);',
    ]);
  });

  it('escribe la memoria dinámica de C con malloc y free', () => {
    const texto = escribir(
      programa('c', [
        global('g', 'int*', null, 'ninguno'),
        global('h', 'int', entero(5), 'static'),
        global('t', 'int', null, 'thread_local'),
        funcion(
          'main',
          'int',
          [],
          [
            declarar('p', 'int*', reservar()),
            asignar(contenido(nombre('p')), entero(4)),
            imprimir(contenido(nombre('p'))),
            liberar(nombre('p')),
            declarar('q', 'int*', nulo()),
            declarar('s', 'int', null, 'static thread_local'),
            asignar('g', direccion('h')),
          ],
        ),
      ]),
    );
    expect(textoPlano(texto)).toEqual([
      '#include <stdio.h>',
      '#include <stdlib.h>',
      '',
      'int *g;',
      'static int h = 5;',
      'thread_local int t;',
      '',
      'int main(void) {',
      '    int *p = malloc(sizeof(int));',
      '    *p = 4;',
      '    printf("%d\\n", *p);',
      '    free(p);',
      '    int *q = nullptr;',
      '    static thread_local int s;',
      '    g = &h;',
      '}',
    ]);
    expect(texto.declaradores['main/0']).toEqual({ linea: 9, columna: 10 });
    expect(texto.declaradores['archivo/0']).toEqual({ linea: 4, columna: 6 });
  });

  it('escribe new y delete en C++, con y sin valor inicial', () => {
    const texto = escribir(
      programa('cpp', [
        funcion(
          'main',
          'int',
          [],
          [
            declarar('p', 'int*', reservar(entero(7))),
            declarar('q', 'int*', reservar()),
            liberar(nombre('p')),
            declarar('r', 'int', null, 'thread_local'),
          ],
        ),
      ]),
    );
    expect(textoPlano(texto).slice(2)).toEqual([
      'int main() {',
      '    int *p = new int{7};',
      '    int *q = new int;',
      '    delete p;',
      '    thread_local int r;',
      '}',
    ]);
  });

  it('escribe los faros sobre un almacén y la estructura que los describe', () => {
    const texto = escribir(
      programa('cpp', [
        almacen('solar', 'static'),
        funcion(
          'main',
          'int',
          [],
          [
            declarar('a', 'Faro*', construir('solar', entero(1))),
            imprimir(miembro(nombre('a'))),
            destruir(nombre('a')),
          ],
        ),
      ]),
    );
    expect(textoPlano(texto)).toEqual([
      '#include <cstdio>',
      '#include <new>',
      '',
      'struct Faro {',
      '    int numero;',
      '    explicit Faro(int n) : numero{n} {',
      '        std::printf("se enciende el %d\\n", numero);',
      '    }',
      '    ~Faro() {',
      '        std::printf("se apaga el %d\\n", numero);',
      '    }',
      '};',
      '',
      'alignas(Faro) static unsigned char solar[sizeof(Faro)];',
      '',
      'int main() {',
      '    Faro *a = new (solar) Faro{1};',
      '    std::printf("%d\\n", a->numero);',
      '    a->~Faro();',
      '}',
    ]);
    expect(texto.faro).toEqual({
      constructor: 6,
      enciende: 7,
      finConstructor: 8,
      destructor: 9,
      apaga: 10,
      finDestructor: 11,
    });
    expect(texto.ocurrencias.filter((o) => o.sentencia === 'main/0').map((o) => o.nombre)).toEqual([
      'a',
      'solar',
    ]);
  });

  it('escribe bloques anidados, parámetros, llamadas sueltas y bloques aún abiertos', () => {
    const texto = escribir(
      programa('c', [
        funcion(
          'poner',
          'void',
          [
            { nombre: 'q', tipo: 'int*' },
            { nombre: 'v', tipo: 'int' },
          ],
          [asignar(contenido(nombre('q')), nombre('v')), devolver()],
        ),
        funcion(
          'main',
          'int',
          [],
          [
            declarar('x', 'int', entero(0)),
            bloque([declarar('x', 'unsigned', null), evaluar(llamar('poner', direccion('x'), entero(2)))]),
            bloque([bytes('a', 16)], { abierto: true }),
          ],
        ),
      ]),
    );
    expect(textoPlano(texto)).toEqual([
      '#include <stdio.h>',
      '',
      'void poner(int *q, int v) {',
      '    *q = v;',
      '    return;',
      '}',
      '',
      'int main(void) {',
      '    int x = 0;',
      '    {',
      '        unsigned x;',
      '        poner(&x, 2);',
      '    }',
      '    {',
      '        char a[16];',
      '}',
    ]);
    expect(texto.bloques['main/1']).toEqual({ apertura: 10, cierre: 13 });
    expect(texto.bloques['main/2']).toEqual({ apertura: 14, cierre: null });
    expect(texto.declaradores['poner/p0']).toEqual({ linea: 3, columna: 17 });
    expect(texto.declaradores['poner/p1']).toEqual({ linea: 3, columna: 24 });
    expect(texto.ocurrencias.filter((o) => o.sentencia === 'poner/p0')).toHaveLength(1);
  });

  it('escribe la reserva de bytes del montón', () => {
    const texto = escribir(
      programa('c', [
        funcion('main', 'int', [], [declarar('a', 'char*', reservarBytes(24)), liberar(nombre('a'))]),
      ]),
    );
    expect(textoPlano(texto).slice(3)).toEqual([
      'int main(void) {',
      '    char *a = malloc(24);',
      '    free(a);',
      '}',
    ]);
  });
});
