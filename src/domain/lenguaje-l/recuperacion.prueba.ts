import { describe, expect, it } from 'vitest';
import { leerPrograma } from './analisis.ts';
import { partirEnFichas } from './lexico.ts';
import * as programas from './programas.ts';
import { analizarExpresion, analizarSintaxis } from './sintactico.ts';

/** Los errores de sintaxis de un programa, con su sitio, en el orden en que se leen. */
const erroresDe = (fuente: string): readonly string[] =>
  analizarSintaxis(partirEnFichas(fuente)).errores.map(
    ({ codigo, tramo: { inicio } }) => `${inicio.linea}:${inicio.columna} ${codigo}`,
  );

describe('después de un error el analizador sigue donde puede empezar otra cosa', () => {
  it.each<readonly [que: string, fuente: string, errores: readonly string[]]>([
    ['otra declaración', 'sea = 1 sea b = 2 3;', ['1:5 inesperado', '1:17 dos-valores-seguidos']],
    [
      'una función con nombre',
      'sea a = 1 2 fn g() { 3 4; }',
      ['1:9 dos-valores-seguidos', '1:22 dos-valores-seguidos'],
    ],
    [
      'pero no una sin nombre, que es parte de lo que se salta',
      'sea a = 1 2 fn(n: Ent) -> Ent { devuelve n; };\nsea b = 3 4;',
      ['1:9 dos-valores-seguidos', '2:9 dos-valores-seguidos'],
    ],
    [
      'la llave que cierra el bloque',
      'fn f() { sea = 1 }\nsea b = 3 4;',
      ['1:14 inesperado', '2:9 dos-valores-seguidos'],
    ],
    [
      'lo que hay detrás de un bloque entero con su `sino`',
      'fn f() { si cierto + { a; } sino { b; } 5 6; }',
      ['1:22 falta-expresion', '1:41 dos-valores-seguidos'],
    ],
    [
      'la sentencia siguiente',
      'fn f() { sea a = 1 2; sea b = 3 4; }',
      ['1:18 dos-valores-seguidos', '1:31 dos-valores-seguidos'],
    ],
  ])('%s', (_, fuente, errores) => {
    expect(erroresDe(fuente)).toEqual(errores);
  });

  it('con demasiados niveles se rinde y no dice nada más', () => {
    const hondo = `fn f() { sea a = ${'('.repeat(250)}1${')'.repeat(250)}; 1 2; }\nsea b = 3 4;`;
    expect(erroresDe(hondo).map((error) => error.split(' ')[1])).toEqual(['demasiado-anidado']);
  });
});

describe('un solo fallo da un solo error', () => {
  it.each<readonly [que: string, fuente: string, error: string]>([
    [
      'dentro de las llaves de una estructura',
      'fn f(p: Particula) -> Particula {\n  si cierto { devuelve p con { y 0.0 }; }\n  devuelve p;\n}',
      '2:34 inesperado',
    ],
    [
      'en un campo con `=`',
      'fn f() { sea a = p0 con { x = 1.0 }; sea b = 2; }\nfn g() {}',
      '1:29 inesperado',
    ],
    ['en una llamada con llaves', 'fn f() {\n  escribe{"a"};\n  sea b = 2;\n}', '2:11 inesperado'],
    [
      'en una estructura dentro de otra',
      'fn f() { sea a = P { q: Q { y 0, b: 1 } }; sea b = 2; }',
      '1:31 inesperado',
    ],
    ['una estructura sin su `{`', 'fn f() { devuelve p con x: 1.0 };\n  sea b = 2;\n}', '1:25 inesperado'],
    [
      'una estructura sin su `}`',
      'fn f() {\n  sea a = p con { x: 1.0;\n  sea b = 2;\n}\nfn g() {}',
      '2:25 sin-cerrar',
    ],
    [
      'una función sin su `{`',
      'fn f()\n  var n = 0;\n  n = n + 1;\n  escribe(texto(n));\n}\nsea b = 2;',
      '1:7 inesperado',
    ],
    ['un `si` sin su `{`', 'fn f(a: Bool) {\n  si a\n    b();\n    c();\n  }\n  d();\n}', '2:7 inesperado'],
    ['un `si` sin llaves', 'fn f(a: Bool) {\n  si a\n    b();\n  d();\n}', '2:7 inesperado'],
    [
      'lo que hay de más antes de una `{`',
      'fn f() Ent, Num {\n  sea b = 2;\n}\nsea c = 3;',
      '1:8 inesperado',
    ],
    ['una `{` que falta con el final detrás', 'sea b = 2;\nfn f() ;', '2:8 inesperado'],
    [
      'una llave que se cuela en mitad de una línea',
      'fn f() {\n  sea a = 1 + } 2;\n  sea b = 3;\n}',
      '2:15 falta-expresion',
    ],
    [
      'una llave de más detrás de una estructura',
      'fn f() {\n  sea a = P { x: 1 }};\n  sea b = 3;\n}',
      '2:21 cierre-de-mas',
    ],
    [
      'una función que se cierra antes de tiempo',
      'fn f() {\n  si cierto {\n  }\n  }\n  var a = 1;\n  sea b = 2;\n  a = 2;\n  escribe(texto(a));\n}\nfn g() {}',
      '4:3 cierre-adelantado',
    ],
    [
      'un paréntesis cerrado con una llave',
      'fn f() {\n  escribe("a"};\n  sea b = 2;\n}',
      '2:14 cierre-cambiado',
    ],
    ['el `si` que falta', 'fn f(a: Bool) {\n  a {\n    devuelve;\n  }\n  sea b = 2;\n}', '2:5 sobra'],
    ['el bucle de C', 'fn f() {\n  for (int i = 0; i < 3; i++) {\n    sea b = 2;\n  }\n}', '2:3 bucle-de-c'],
    ['una función anónima que no se cierra', 'fn f() {\n  sea g = fn() {\n    a();', '3:9 sin-cerrar'],
    [
      'una estructura declarada dentro',
      'fn f() {\n  estructura A { x: Ent }\n  sea a = 1;\n}',
      '2:3 declaracion-dentro-de-funcion',
    ],
    ['cincuenta llaves de más', `sea a = 1; ${'}'.repeat(50)} sea b = 2;`, '1:12 cierre-de-mas'],
    ['una variable con nombre reservado', 'fn f() { sea para = 1; sea b = 2; }', '1:14 nombre-reservado'],
    ['una función con nombre reservado', 'fn si(a: Ent) { sea b = 2; }', '1:4 nombre-reservado'],
    ['un `sino` sin su `si`', 'fn f() {\n  sino {\n    sea a = 1;\n  }\n  sea b = 2;\n}', '2:3 sino-sin-si'],
    ['un `else if` sin su `si`', 'fn f() {\n  else if cierto { }\n}', '2:3 sino-sin-si'],
    ['un `;` entre el `si` y su `sino`', 'fn f() { si cierto { }; sino { } }', '1:23 sobra-punto-y-coma'],
    ['un bloque suelto', 'fn f() {\n  {\n    sea a = 1;\n  }\n  sea b = 2;\n}', '2:3 bloque-suelto'],
    ['un bloque suelto fuera', 'fn f() {}\n{ sea a = 1; }\nsea b = 2;', '2:1 bloque-suelto'],
    ['un operador al empezar', 'fn f() {\n  + 1;\n  sea b = 2;\n}', '2:3 no-empieza-sentencia'],
    ['un operador al empezar, fuera', 'fn f() {}\n+ 3;\nsea b = 2;', '2:1 no-empieza-sentencia'],
    ['un paréntesis al empezar', 'fn f() {\n  );\n  sea b = 2;\n}', '2:3 cierre-de-mas'],
    ['el final de un comentario de C', 'fn f() {\n  */ sea a = 1;\n}', '2:3 no-empieza-sentencia'],
    ['los campos con `;`', 'estructura P { x: Num; y: Num; }\nsea b = 2;', '1:22 punto-y-coma-por-coma'],
    ['los valores de los campos con `;`', 'sea p = P { x: 1; y: 2; };', '1:17 punto-y-coma-por-coma'],
    ['los parámetros con `;`', 'fn f(a: Ent; b: Ent) { a; b; }', '1:12 punto-y-coma-por-coma'],
    ['los tipos de los parámetros delante', 'fn f(int a, int b) { a; b; }', '1:6 tipo-delante'],
    ['los dos puntos de Python', 'fn f() :\n  var n = 0;\n  n = 1;\n}', '1:8 bloque-con-dos-puntos'],
    [
      'los dos puntos en un `si`',
      'fn f() {\n  si cierto:\n    f();\n  f();\n}',
      '2:12 bloque-con-dos-puntos',
    ],
    ['los dos puntos y nada más', 'fn f() :', '1:8 bloque-con-dos-puntos'],
    ['una firma sin cerrar', 'fn f(\n  var n = 0;\n  n = 1;\n}\nfn g() {}', '1:6 sin-cerrar'],
    ['una firma que falta', 'fn f\n  var n = 0;\n  n = 1;\n}\nfn g() {}', '1:5 inesperado'],
    ['una función sin nombre', 'fn 3()\n  var n = 0;\n  n = 1;\n}\nfn g() {}', '1:4 inesperado'],
    ['una firma mala con su `{`', 'fn f(3) {\n  var n = 0;\n  n = 1;\n}\nfn g() {}', '1:6 inesperado'],
    ['una cabecera borrada', '  var n = 0;\n  n = 1;\n  f(n);\n}\nfn g() {}', '1:3 falta-cabecera'],
    [
      'un tipo mal puesto con llaves detrás',
      'P p = P { x: 1 };\nestructura P { x: Ent }',
      '1:1 tipo-delante',
    ],
  ])('%s', (_, fuente, error) => {
    expect(erroresDe(fuente)).toEqual([error]);
  });

  it('y dos fallos, dos', () => {
    expect(erroresDe('fn f(a: Ent, b: Ent) { si a = 1 y b = 2 {} }')).toEqual([
      '1:29 igual-por-comparacion',
      '1:37 igual-por-comparacion',
    ]);
    // Solo sobra una llave, así que con ella no se pueden explicar las dos que faltan.
    expect(erroresDe('fn f()\n  a();\n}\nfn g()\n  b();')).toEqual(['1:7 inesperado', '4:7 inesperado']);
    expect(erroresDe('fn f() {\n  }\n  a();\n}\n}')).toEqual(['2:3 cierre-adelantado', '5:1 cierre-de-mas']);
    expect(erroresDe('estructura P {\n  Num x;\n  Num y;\n};')).toEqual([
      '2:3 tipo-delante',
      '2:8 punto-y-coma-por-coma',
      '4:2 sobra-punto-y-coma',
    ]);
    // La palabra a medias está en la función de dentro, y la sentencia de fuera no es ella.
    expect(erroresDe('fn f() {\n  sea g = fn() {\n    dev')).toEqual([
      '3:5 palabra-mal-escrita',
      '3:8 sin-cerrar',
    ]);
    // Falta la `}` de la estructura: ese `;` es el de la sentencia.
    expect(erroresDe('fn f() { sea a = P { x: 1; }')).toEqual(['1:26 sin-cerrar']);
  });
});

describe('al estropear una sola ficha de un programa', () => {
  const ESTROPEAR = {
    quitarla: () => '',
    repetirla: (lexema: string) => `${lexema} ${lexema}`,
    'poner un nombre': () => 'zz',
    'poner un número': () => '7',
    'poner un `=`': () => '=',
    'poner un `(`': () => '(',
  } as const;

  it.each(Object.entries(ESTROPEAR))('%s da casi siempre uno o dos errores', (_, estropear) => {
    const cuantos = Object.values(programas).flatMap((fuente) => {
      const { texto, fichas } = partirEnFichas(fuente);
      return fichas.slice(0, -1).map(({ tramo: { inicio, fin }, lexema }) => {
        const roto = texto.slice(0, inicio.indice) + estropear(lexema) + texto.slice(fin.indice);
        return leerPrograma(roto).errores.length;
      });
    });
    expect(Math.max(...cuantos)).toBeLessThanOrEqual(4);
    expect(cuantos.filter((errores) => errores > 2).length / cuantos.length).toBeLessThan(0.01);
  });
});

describe('lo que se parece a un error y no lo es', () => {
  it.each([
    ['una función sin nombre al principio de la línea', 'fn f() {\nfn(n: Ent) { };\n}'],
    ['una variable al principio de la línea', 'fn f() {\nsea a = 1;\n}'],
    ['una resta suelta', 'fn f(a: Ent, b: Ent) { a - b; }'],
    ['menos menos con algo detrás', 'fn f(a: Ent, b: Ent) { a - -b; }'],
    ['un texto unido a otro', 'fn f(a: Texto, b: Texto) { a ++ b; }'],
    ['un nombre que en otro lenguaje es una palabra', 'fn f() { sea loop = 1; loop + 1; }'],
  ])('%s', (_, fuente) => {
    expect(erroresDe(fuente)).toEqual([]);
  });
});

describe('cada error está donde se ha escrito mal', () => {
  it.each<readonly [fuente: string, errores: readonly string[]]>([
    ['fn f() { 2 += 3; }', ['1:12 asignacion-como-valor']],
    ['fn f(a: Ent) { a + ; }', ['1:20 falta-expresion']],
    ['fn f(a: Ent) { a + - ; }', ['1:22 falta-expresion']],
    ['fn f(a: Ent) { a++ }', ['1:16 asignacion-compuesta', '1:19 falta-punto-y-coma']],
    ['fn f(b: Bool) { si b = b { } }', ['1:22 igual-por-comparacion']],
    ['fn f(a: Ent) { para i en a { } }', ['1:28 inesperado']],
    ['fn f(a: Bool) { si a { 1: 2; } }', ['1:25 sobra']],
    // Lo que falta al final de una línea se señala ahí, aunque lo siguiente esté mucho más abajo.
    ['sea a = 1 +\n\n\n', ['1:12 falta-expresion']],
    ['sea a =\n\nsea b = 1;', ['1:8 falta-expresion']],
    ['sea\n\n', ['1:4 inesperado']],
    ['fn f(a: Ent,\n b\n\n) {}', ['2:2 falta-tipo']],
    // En `Num x, y` el tipo es de los dos, y deja de serlo en cuanto uno trae el suyo.
    [
      'estructura P {\n  double x, y;\n  int z;\n};',
      ['2:3 tipo-delante', '2:14 punto-y-coma-por-coma', '4:2 sobra-punto-y-coma'],
    ],
    ['estructura P { Num x, y: Ent, z }', ['1:16 tipo-delante', '1:31 falta-tipo']],
    ['estructura P { x; y }', ['1:16 falta-tipo', '1:17 punto-y-coma-por-coma']],
    ['fn f(a; b) { a; }', ['1:6 falta-tipo', '1:7 punto-y-coma-por-coma']],
    ['sea p = P { x: 1; y; };', ['1:17 punto-y-coma-por-coma', '1:19 falta-valor-del-campo']],
    // Con algo que sobra detrás del nombre se sabe igual cuál es el tipo.
    ['fn f(int a = 3) {}', ['1:6 tipo-delante', '1:12 inesperado']],
    ['fn f(int a, int b = 2) {}', ['1:6 tipo-delante', '1:19 inesperado']],
    ['estructura P { Num x y }', ['1:16 tipo-delante', '1:22 inesperado']],
    ['estructura P { x, Num y, z }', ['1:16 falta-tipo', '1:19 tipo-delante']],
    ['fn f(void, int a) {}', ['1:6 falta-nombre', '1:12 tipo-delante']],
    // El `=` que hay donde va la llave se dice una vez, abra algo después o no.
    ['fn f() = 1;\nsea b = ;', ['1:8 bloque-con-igual', '2:9 falta-expresion']],
    ['fn f() = {\n  sea a = ;\n}', ['1:8 bloque-con-igual', '2:11 falta-expresion']],
    // Una llave doblada no abre nada. Si tiene su cierre, es un bloque suelto.
    ['sea f = fn() { {\n  sea a = ;\n};', ['1:16 llave-de-mas', '2:11 falta-expresion']],
    // La `}` que ya se ha echado en falta en una función no hace que sobre una `{` en la siguiente.
    [
      'fn f() {\n  si cierto {\n    escribe("a");\n}\nfn g() {\n  { sea a = 1; }\n}',
      ['4:2 sin-cerrar', '6:3 bloque-suelto'],
    ],
    ['fn f() { { sea a = ; } }', ['1:10 bloque-suelto', '1:20 falta-expresion']],
  ])('%s', (fuente, errores) => {
    expect(erroresDe(fuente)).toEqual(errores);
  });
});

describe('los errores que no son del programa', () => {
  const fallo = new Error('de quien escucha');
  const alSuceder = (): never => {
    throw fallo;
  };

  it('no se confunden con los suyos', () => {
    expect(() => analizarSintaxis(partirEnFichas('sea a = 1;'), { alSuceder })).toThrow(fallo);
    expect(() => analizarSintaxis(partirEnFichas('fn f() { a; }'), { alSuceder })).toThrow(fallo);
    expect(() => analizarExpresion(partirEnFichas('1 + 2'), { alSuceder })).toThrow(fallo);
  });
});
