import { describe, expect, test } from 'vitest';
import { leerPrograma, partir } from './programa.ts';
import type { Programa } from './programa.ts';

const leer = (funciones: string, llamada: string): Programa => {
  const leido = leerPrograma(funciones, llamada);
  if ('error' in leido) throw new Error(leido.error);
  return leido;
};
const quejaDe = (funciones: string, llamada: string): string | null => {
  const leido = leerPrograma(funciones, llamada);
  return 'error' in leido ? leido.error : null;
};
/** Quién gana entre las dos primeras, y por qué. */
const duelo = (funciones: string, llamada: string) => {
  const [primero] = leer(funciones, llamada).duelos;
  return primero === undefined ? null : { gana: primero.gana, porque: primero.porque };
};

const MOSTRAR = `void mostrar(int);
void mostrar(double);
void mostrar(const char*);
void mostrar(char, int);
void apuntar(char);`;

describe('lo que se lee', () => {
  test('de un programa entero, la última línea es la llamada', () => {
    expect(partir('void f(int);\nvoid f(long);\n\nf(1);\n\n')).toEqual({
      funciones: 'void f(int);\nvoid f(long);\n',
      llamada: 'f(1);',
    });
    expect(partir('f(1);')).toEqual({ funciones: '', llamada: 'f(1);' });
  });

  test('las funciones, como están escritas, y a cuál se llama', () => {
    const { nombre, funciones } = leer(MOSTRAR, "mostrar('A');");
    expect(nombre).toBe('mostrar');
    expect(funciones.map(({ firma }) => firma)).toEqual([
      'mostrar(int)',
      'mostrar(double)',
      'mostrar(const char*)',
      'mostrar(char, int)',
      'apuntar(char)',
    ]);
    expect(funciones.map(({ seLlamaIgual }) => seLlamaIgual)).toEqual([true, true, true, true, false]);
  });

  test('de qué tipo es cada argumento, y si es un lvalue', () => {
    const { argumentos } = leer('void f(int, double, const char*);\nint n = 3;', 'f(n, 2.5, "hola");');
    expect(argumentos).toEqual([
      { texto: 'n', tipo: 'int', lvalue: true },
      { texto: '2.5', tipo: 'double', lvalue: false },
      { texto: '"hola"', tipo: 'const char[5]', lvalue: true },
    ]);
  });

  test('el punto y coma de la llamada se puede olvidar', () => {
    expect(quejaDe('void f(int);', 'f(1)')).toBeNull();
  });
});

describe('lo que hay que hacerle a cada argumento', () => {
  const rangosDe = (funciones: string, llamada: string) =>
    leer(funciones, llamada).funciones.map(({ llegadas }) => llegadas.map(({ rango }) => rango));

  test('las cinco alturas de la tabla del capítulo, con un short', () => {
    const funciones = `struct Medida { Medida(short); };
void f(short);
void f(int);
void f(long);
void f(Medida);
void f(...);
short s = 1;`;
    expect(rangosDe(funciones, 'f(s);')).toEqual([
      ['exacta'],
      ['promocion'],
      ['conversion'],
      ['constructor'],
      ['puntos'],
    ]);
  });

  test('en una plantilla se ve qué valen sus huecos', () => {
    const [plantilla] = leer('template <class T> void guardar(T*);\nint n = 7;', 'guardar(&n);').funciones;
    expect(plantilla).toMatchObject({ firma: 'guardar(T*)', huecos: 'T = int', fallo: null });
  });
});

describe('las que no valen', () => {
  test.each([
    ['void f(int, int);', 'f(1);', 'falta uno'],
    ['void f(int, int, int, int = 0);', 'f(1);', 'faltan dos'],
    ['void f();', 'f(1);', 'sobra uno'],
    ['void f(int = 0);', 'f(1, 2, 3);', 'sobran dos'],
    ['void f(const char*);', 'f(1);', 'no llega'],
    ['void f(int&);', 'f(1);', 'no llega'],
    ['template <class T> void f(T*);', 'f(1);', 'no encaja'],
    ['template <class T> void f(T, T);', 'f(1, 2.5);', 'no encaja'],
  ])('%s con %s: %s', (funcion, llamada, corto) => {
    const [suya] = leer(funcion, llamada).funciones;
    expect(suya?.fallo?.corto).toBe(corto);
    expect(suya?.fallo?.largo).toMatch(/\.$/u);
    expect(suya?.llegadas).toEqual([]);
  });

  test('borrada, sigue valiendo para que la elijan', () => {
    const [suya] = leer('void f(int) = delete;\nvoid f(long);', 'f(1);').funciones;
    expect(suya).toMatchObject({ fallo: null, borrada: true });
  });
});

describe('de dos en dos', () => {
  test('gana la que tiene que hacer menos', () => {
    expect(duelo(MOSTRAR, "mostrar('A');")).toEqual({
      gana: 0,
      porque: "Recibe mejor `'A'`: aquí se agranda a `int`, y en la otra se convierte en `double`.",
    });
  });

  test('si cada una gana en un argumento, no gana ninguna', () => {
    const { duelos } = leer('void pagar(int, double);\nvoid pagar(double, int);', 'pagar(20, 12);');
    expect(duelos).toHaveLength(1);
    expect(duelos[0]).toMatchObject({ una: 0, otra: 1, gana: null, enCada: [-1, 1] });
  });

  test('un texto llega a bool antes que a std::string', () => {
    expect(duelo('void escribir(bool);\nvoid escribir(std::string);', 'escribir("hola");')?.gana).toBe(0);
  });

  test('con todo igual, una función corriente le gana a una plantilla', () => {
    const funciones = 'template <class T> void guardar(T);\nvoid guardar(int);';
    expect(duelo(funciones, 'guardar(7);')).toEqual({
      gana: 1,
      porque: 'Reciben los argumentos igual de bien, y esta no es una plantilla.',
    });
  });

  test('solo se enfrentan las que valen', () => {
    const { duelos } = leer(MOSTRAR, "mostrar('A');");
    expect(duelos.map(({ una, otra }) => [una, otra])).toEqual([[0, 1]]);
  });
});

describe('lo que no se puede leer', () => {
  test.each([
    [
      'void f(int)',
      'f(1);',
      'Falta el `;` que termina la declaración, o una `,` antes del nombre siguiente.',
    ],
    ['void f(int);', 'g(1);', 'Ninguna de las funciones se llama `g`.'],
    ['void f(int);', '1 + 2;', 'La última línea tiene que ser una llamada, como `f(1);`.'],
    ['void f(int);', 'f(1); f(2);', 'Escribe una sola llamada.'],
    ['void f(int);', 'f();', 'Dale algún argumento. Sin ellos no hay nada que comparar.'],
    ['void f(int);', 'f(x);', 'Nadie ha declarado `x`.'],
    ['void f(int, int, int, int);', 'f(1, 2, 3, 4);', 'Aquí caben tres argumentos.'],
    ['', 'f(1);', 'Escribe alguna función.'],
  ])('%j con %j', (funciones, llamada, queja) => {
    expect(quejaDe(funciones, llamada)).toBe(queja);
  });

  test('más funciones de las que caben', () => {
    const muchas = ['int', 'long', 'char', 'bool', 'float', 'double', 'short'].map((t) => `void f(${t});`);
    expect(quejaDe(muchas.join('\n'), 'f(1);')).toBe('Aquí caben seis funciones.');
  });

  test('una clase que hereda de otra, porque no se sabría comparar', () => {
    const funciones = 'struct A {};\nstruct B : A {};\nvoid f(A);\nB b;';
    expect(quejaDe(funciones, 'f(b);')).toBe('Aquí las clases no heredan unas de otras.');
  });

  test('y dos funciones iguales', () => {
    expect(quejaDe('void f(int);\nint f(int);', 'f(1);')).toBe(
      'Hay dos `f(int)`. Con los mismos parámetros es la misma función escrita dos veces.',
    );
  });

  test('también si se han escrito distintas, y dice por qué son la misma', () => {
    expect(quejaDe('void f(int);\nvoid f(const int);', 'f(1);')).toBe(
      '`f(int)` y `f(const int)` son la misma función, escrita dos veces. El `const` de un parámetro que se copia no cuenta.',
    );
    expect(quejaDe('void f(int a);\nvoid f(int b);', 'f(1);')).toBe(
      '`f(int a)` y `f(int b)` son la misma función, escrita dos veces, porque reciben lo mismo.',
    );
  });
});
