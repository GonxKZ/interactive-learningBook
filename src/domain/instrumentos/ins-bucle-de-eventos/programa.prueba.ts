import { describe, expect, it } from 'vitest';
import { leer } from './programa.ts';
import type { Programa } from './programa.ts';

/** El programa leído. Si no se entiende, la prueba falla con lo que diría al lector. */
function leido(texto: string): Programa {
  const programa = leer(texto);
  if ('error' in programa) throw new Error(programa.error);
  return programa;
}
const queFalla = (texto: string): string => {
  const programa = leer(texto);
  return 'error' in programa ? programa.error : 'se entiende';
};

describe('lo que se entiende', () => {
  it('escribir, con uno o varios textos', () => {
    const [principal] = leido(`console.log('uno');\nconsole.log("dos", 'tres')`).funciones;
    expect(principal.sentencias).toEqual([
      { tipo: 'escribe', linea: 1, textos: [{ literal: 'uno' }] },
      { tipo: 'escribe', linea: 2, textos: [{ literal: 'dos' }, { literal: 'tres' }] },
    ]);
  });

  it('un temporizador con una función escrita allí mismo', () => {
    const { funciones } = leido(`setTimeout(() => console.log('uno'), 20);`);
    expect(funciones[0].sentencias).toEqual([
      { tipo: 'temporizador', linea: 1, funcion: 1, milisegundos: 20 },
    ]);
    expect(funciones[1]).toEqual({
      nombre: null,
      linea: 1,
      asincrona: false,
      devuelve: true,
      parametros: [],
      sentencias: [{ tipo: 'escribe', linea: 1, textos: [{ literal: 'uno' }] }],
    });
  });

  it('por debajo de un milisegundo, Node espera uno', () => {
    for (const espera of [', 0', ', 1', '']) {
      const [{ sentencias }] = leido(`setTimeout(() => {}${espera});`).funciones;
      expect(sentencias).toMatchObject([{ tipo: 'temporizador', milisegundos: 1 }]);
    }
  });

  it('una promesa cumplida con varias funciones detrás, cada una en su línea', () => {
    const { funciones } = leido(
      `Promise.resolve()\n  .then(() => console.log('uno'))\n  .then(() => {\n    console.log('dos');\n  });`,
    );
    expect(funciones[0].sentencias).toEqual([{ tipo: 'cumplida', linea: 1, detras: [1, 2] }]);
    expect(funciones.map(({ linea }) => linea)).toEqual([1, 2, 3]);
    expect(funciones[2]).toMatchObject({ devuelve: false, sentencias: [{ tipo: 'escribe', linea: 4 }] });
  });

  it('funciones con nombre, que se pueden usar antes de escribirlas', () => {
    const { funciones } = leido(
      `pide('Ana').then(fin);\nasync function pide(quien) {\n  console.log(quien, 'pide');\n  await null;\n}\nfunction fin() {}`,
    );
    const pide = funciones.findIndex(({ nombre }) => nombre === 'pide');
    const fin = funciones.findIndex(({ nombre }) => nombre === 'fin');
    expect(funciones[0].sentencias).toEqual([
      { tipo: 'llama', linea: 1, funcion: pide, valores: [{ literal: 'Ana' }], detras: [fin] },
    ]);
    expect(funciones[pide]).toMatchObject({
      asincrona: true,
      parametros: ['quien'],
      linea: 2,
      sentencias: [
        { tipo: 'escribe', textos: [{ parametro: 'quien' }, { literal: 'pide' }] },
        { tipo: 'espera', linea: 4, funcion: null, valores: [] },
      ],
    });
  });

  it('esperar a otra función', () => {
    const { funciones } = leido(`async function f() {\n  await g();\n}\nasync function g() {}`);
    expect(funciones[1]).toMatchObject({ sentencias: [{ tipo: 'espera', linea: 2, funcion: 2 }] });
  });

  it('un parámetro se ve desde las funciones de dentro', () => {
    const { funciones } = leido(`function f(que) {\n  setTimeout(() => console.log(que), 0);\n}`);
    expect(funciones[2]).toMatchObject({ sentencias: [{ textos: [{ parametro: 'que' }] }] });
  });

  it('los comentarios y los renglones en blanco no cuentan, pero guardan su sitio', () => {
    const [{ sentencias }] = leido(`// nada\n\nconsole.log('uno'); // sigue`).funciones;
    expect(sentencias).toMatchObject([{ linea: 3 }]);
  });
});

describe('lo que no se entiende dice qué falta y en qué línea', () => {
  it.each([
    ['', 'Escribe al menos una línea.'],
    ['// nada', 'Escribe al menos una línea.'],
    ['const x = 1;', 'Línea 1. Aquí no hay variables. Escribe el texto entre comillas, donde haga falta.'],
    [
      `console.log('a');\nif (x) {}`,
      'Línea 2. Aquí no hay `if` ni bucles. Una función puede volver a apuntarse a sí misma.',
    ],
    [`console.log('a`, 'Línea 1. Falta la comilla que cierra el texto.'],
    ['console.log(x);', 'Línea 1. No se sabe qué es `x`. Los textos van entre comillas.'],
    [`setTimeout(console.log('a'), 0);`, "Línea 1. Aquí va una función, como `() => console.log('uno')`."],
    ['otra();', 'Línea 1. No hay ninguna función que se llame `otra`.'],
    [`setTimeout(() => {}, 'a');`, 'Línea 1. Aquí van los milisegundos, con cifras.'],
    ['Promise.resolve();', 'Línea 1. A esta promesa le falta un `.then` con lo que hay que hacer después.'],
    ['Promise.resolve().catch(() => {});', 'Línea 1. Aquí solo hay `then`, porque ninguna promesa falla.'],
    [
      'function f() {}\nf().then(f);',
      'Línea 2. `f` no es `async`, así que no da ninguna promesa y no tiene `then`.',
    ],
    ['function f() {\n  await null;\n}', 'Línea 2. `await` solo puede ir en una función `async`.'],
    ['function f() {', 'Línea 1. Falta la llave que cierra.'],
    ['function f() {}\nfunction f() {}', 'Línea 2. Ya hay otra función que se llama `f`.'],
    ['function f(a) {}\nf();', 'Línea 2. A `f` hay que darle un texto.'],
    ["function f(a, b) {}\nf('x');", 'Línea 2. A `f` hay que darle 2 textos.'],
    [
      'function f(a) {}\nsetTimeout(f, 0);',
      'Línea 2. A `f` hay que darle un texto. Llámala dentro de `() => f(…)`.',
    ],
    ['¿?', 'Línea 1. Aquí sobra `¿`.'],
    [`console.log('a') console.log('b')`, 'Línea 1. Entre una cosa y otra va un punto y coma.'],
  ])('%j', (texto, error) => {
    expect(queFalla(texto)).toBe(error);
  });

  it('caben veinte renglones', () => {
    const lineas = (cuantas: number) => Array.from({ length: cuantas }, () => `console.log('a');`).join('\n');
    expect(queFalla(lineas(20))).toBe('se entiende');
    expect(queFalla(lineas(21))).toBe('Caben 20 líneas y hay 21.');
  });
});
