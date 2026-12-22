import { describe, expect, it } from 'vitest';
import { empezar } from './maquina.ts';
import type { Accion, Configuracion, Suceso } from './maquina.ts';
import { describir, enC, enLista, narrar } from './textos.ts';

describe('cada línea, en C', () => {
  it.each([
    [{ hace: 'crear', en: 'a' }, 'char *a = crear();'],
    [{ hace: 'copiar', en: 'c', de: 'a' }, 'char *c = a;'],
    [{ hace: 'mirar', cual: 'a' }, 'mirar(a);'],
    [{ hace: 'guardar', cual: 'b' }, 'guardar(b);'],
    [{ hace: 'liberar', cual: 'b', hueco: '1' }, 'free(b);'],
    [{ hace: 'preguntar', salta: 3 }, 'if (falla)'],
    [{ hace: 'si-falla', dentro: [] }, 'if (falla)'],
    [{ hace: 'salir' }, 'return 1;'],
  ] as const)('%j se escribe %s', (linea, codigo) => {
    expect(enC(linea)).toBe(codigo);
  });
});

describe('las listas de nombres', () => {
  it.each([
    [[], ''],
    [['a'], '`a`'],
    [['a', 'b'], '`a` y `b`'],
    [['a', 'b', 'c'], '`a`, `b` y `c`'],
  ])('%j', (nombres, texto) => {
    expect(enLista(nombres)).toBe(texto);
  });
});

describe('lo que se cuenta de cada suceso', () => {
  const casos: readonly (readonly [Suceso, string, readonly string[]])[] = [
    [
      { tipo: 'crea', variable: 'a' },
      '`crear` pide un trozo de memoria, y `a` guarda su dirección.',
      ['variable-a', 'trozo-a', 'programa'],
    ],
    [
      { tipo: 'copia', variable: 'c', de: 'a', trozo: 'a' },
      '`c` guarda la misma dirección que `a`. Hay dos variables y un solo trozo.',
      ['variable-c', 'trozo-a', 'programa'],
    ],
    [
      { tipo: 'usa', variable: 'a', trozo: 'a' },
      '`mirar` lee el trozo de `a` y lo deja como estaba.',
      ['programa'],
    ],
    [
      { tipo: 'usa', variable: 'c', trozo: 'a' },
      '`mirar` lee el trozo de `a`, al que llega por `c`, y lo deja como estaba.',
      ['programa'],
    ],
    [
      { tipo: 'guarda', variable: 'b', trozo: 'b' },
      '`guardar` se queda con el trozo de `b` y lo libera cuando acaba con él.',
      ['variable-b', 'trozo-b', 'programa'],
    ],
    [
      { tipo: 'libera', variable: 'b', trozo: 'b' },
      '`free(b)` libera el trozo de `b` y la variable sigue guardando la dirección, que ya no sirve para nada.',
      ['variable-b', 'trozo-b', 'programa'],
    ],
    [
      { tipo: 'comprueba', falla: true },
      'Algo ha fallado, y el programa entra en la salida de en medio.',
      ['programa'],
    ],
    [
      { tipo: 'comprueba', falla: false },
      'No ha fallado nada, y el programa se salta la salida de en medio.',
      ['programa'],
    ],
    [
      { tipo: 'pone', hueco: '2', variable: 'a' },
      '`free(a)` está ahora en el hueco 2. El programa vuelve a empezar.',
      ['programa/hueco-2', 'programa'],
    ],
    [
      { tipo: 'quita', hueco: '2', variable: 'a' },
      '`free(a)` ya no está en el hueco 2. El programa vuelve a empezar.',
      ['programa/hueco-2', 'programa'],
    ],
    [
      { tipo: 'cambia-de-camino', falla: true },
      'Esta vez algo va a fallar a mitad de camino. El programa vuelve a empezar.',
      ['programa'],
    ],
    [
      { tipo: 'cambia-de-camino', falla: false },
      'Esta vez no va a fallar nada. El programa vuelve a empezar.',
      ['programa'],
    ],
    [
      { tipo: 'termina', fin: { como: 'limpio' } },
      'El programa acaba con todo lo que pidió liberado.',
      ['programa'],
    ],
    [
      { tipo: 'termina', fin: { como: 'fuga', trozos: ['a'] } },
      'El programa acaba y el trozo de `a` se queda sin liberar.',
      ['programa', 'trozo-a'],
    ],
    [
      { tipo: 'termina', fin: { como: 'fuga', trozos: ['a', 'b'] } },
      'El programa acaba y los trozos de `a` y `b` se quedan sin liberar.',
      ['programa', 'trozo-a', 'trozo-b'],
    ],
    [
      { tipo: 'no-procede', razon: 'terminado' },
      'El programa ya ha acabado. Mueve un `free` o vuelve atrás para ejecutarlo otra vez.',
      [],
    ],
    [{ tipo: 'no-procede', razon: 'mismo-camino' }, 'El programa ya iba por ese camino.', []],
    [
      { tipo: 'no-procede', razon: 'un-solo-camino' },
      'Este programa no tiene ninguna salida a mitad de camino.',
      [],
    ],
    [
      { tipo: 'no-procede', razon: 'hueco-desconocido', hueco: '7', variable: 'a' },
      'Este programa no tiene un hueco 7.',
      [],
    ],
    [
      { tipo: 'no-procede', razon: 'aun-no-existe', hueco: '1', variable: 'c' },
      'En el hueco 1 no hay ninguna `c` declarada.',
      [],
    ],
  ];

  it.each(casos)('%j', (suceso, texto, piezas) => {
    expect(narrar(suceso)).toEqual({ texto, piezas });
  });

  it('lo que C no define se cuenta como cosa de la norma', () => {
    const tropiezo = { variable: 'c', trozo: 'a', donde: 4 };
    expect(narrar({ tipo: 'termina', fin: { como: 'doble-liberacion', ...tropiezo } })).toEqual({
      texto:
        '`free(c)` intenta liberar el trozo de `a`, que ya estaba liberado. C no define lo que pasa después, y el programa se detiene aquí.',
      piezas: ['programa', 'trozo-a'],
      categoria: 'norma',
    });
    expect(narrar({ tipo: 'termina', fin: { como: 'uso-tras-liberar', ...tropiezo } })).toEqual({
      texto:
        'Esta línea usa `c`, y el trozo de `a` ya está liberado. C no define lo que pasa después, y el programa se detiene aquí.',
      piezas: ['programa', 'trozo-a'],
      categoria: 'norma',
    });
  });
});

describe('lo que se dice antes de hacerlo', () => {
  const configuracion: Configuracion = {
    lineas: [
      { hace: 'crear', en: 'a' },
      { hace: 'hueco', id: '1' },
      { hace: 'hueco', id: '2' },
    ],
    falla: false,
    puestos: [{ hueco: '1', variable: 'a' }],
  };
  const inicial = empezar(configuracion);
  const seguir: Accion = { tipo: 'seguir' };

  it('seguir dice qué línea toca, o que ya no queda ninguna', () => {
    expect(describir(seguir, inicial)).toBe('Ejecuta `char *a = crear();`');
    expect(describir(seguir, { ...inicial, ahora: 1 })).toBe('Ejecuta `free(a);`');
    expect(describir(seguir, { ...inicial, ahora: 2 })).toBe('Acaba el programa');
    expect(describir(seguir, { ...inicial, ahora: 1, fin: { como: 'limpio' } })).toBe('Acaba el programa');
  });

  it.each([
    ['1', 'a', 'Quita `free(a)` del hueco 1'],
    ['2', 'a', 'Pon `free(a)` en el hueco 2'],
    ['1', 'b', 'Pon `free(b)` en el hueco 1'],
  ])('en el hueco %s, con %s', (hueco, variable, texto) => {
    expect(describir({ tipo: 'poner', hueco, variable }, inicial)).toBe(texto);
  });

  it('cambiar de camino', () => {
    expect(describir({ tipo: 'camino', falla: true }, inicial)).toBe('Haz que algo falle a mitad de camino');
    expect(describir({ tipo: 'camino', falla: false }, inicial)).toBe('Haz que no falle nada');
  });
});
