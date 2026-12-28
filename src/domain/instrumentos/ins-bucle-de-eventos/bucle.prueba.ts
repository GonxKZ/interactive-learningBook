import { describe, expect, it } from 'vitest';
import { arrancar, darPaso, queToca } from './bucle.ts';
import type { Estado } from './bucle.ts';

const PASOS = 200;

/** Todos los estados por los que pasa un programa, del primero al último. */
function historia(programa: string, pasos = PASOS): readonly Estado[] {
  const estados = [arrancar(programa)];
  for (let van = 0; van < pasos; van += 1) {
    const ahora = estados.at(-1);
    if (ahora === undefined || queToca(ahora) === null) break;
    estados.push(darPaso(ahora).estado);
  }
  return estados;
}
const escrito = (programa: string): readonly string[] => historia(programa).at(-1)?.escrito ?? [];

describe('el orden es el de Node', () => {
  it('el programa, las promesas y los temporizadores', () => {
    expect(
      escrito(`setTimeout(() => console.log('el temporizador'), 0);
Promise.resolve().then(() => console.log('la promesa'));
console.log('la última línea');`),
    ).toEqual(['la última línea', 'la promesa', 'el temporizador']);
  });

  it('entre dos temporizadores se vacía la cola de microtareas, con lo que haya entrado mientras', () => {
    expect(
      escrito(`setTimeout(() => {
  console.log('temporizador 1');
  Promise.resolve()
    .then(() => console.log('la pedida en el 1'))
    .then(() => console.log('la que venía detrás'));
}, 0);
setTimeout(() => console.log('temporizador 2'), 0);`),
    ).toEqual(['temporizador 1', 'la pedida en el 1', 'la que venía detrás', 'temporizador 2']);
  });

  it('dos cadenas de promesas se turnan', () => {
    expect(
      escrito(`Promise.resolve().then(() => console.log('a1')).then(() => console.log('a2'));
Promise.resolve().then(() => console.log('b1')).then(() => console.log('b2'));`),
    ).toEqual(['a1', 'b1', 'a2', 'b2']);
  });

  it('lo que hay detrás de un `await` es otra microtarea', () => {
    expect(
      escrito(`async function pide(quien) {
  console.log(quien, 'pide');
  await null;
  console.log(quien, 'recibe');
}
setTimeout(() => console.log('el plazo'), 0);
pide('Ana');
pide('Luis').then(() => console.log('Luis ha acabado'));
console.log('fin del programa');`),
    ).toEqual([
      'Ana pide',
      'Luis pide',
      'fin del programa',
      'Ana recibe',
      'Luis recibe',
      'Luis ha acabado',
      'el plazo',
    ]);
  });

  it('esperar a otra función espera a que acabe entera', () => {
    expect(
      escrito(`async function f() {
  console.log('f1');
  await g();
  console.log('f2');
}
async function g() {
  console.log('g1');
  await null;
  console.log('g2');
}
f().then(() => console.log('ya f'));
Promise.resolve().then(() => console.log('a')).then(() => console.log('b')).then(() => console.log('c'));
console.log('fin');`),
    ).toEqual(['f1', 'g1', 'fin', 'g2', 'a', 'f2', 'b', 'ya f', 'c']);
  });

  it('una función que devuelve una promesa retrasa a la que venga detrás', () => {
    expect(
      escrito(`Promise.resolve()
  .then(() => Promise.resolve().then(() => console.log('dentro')))
  .then(() => console.log('fuera'));
Promise.resolve()
  .then(() => console.log('1'))
  .then(() => console.log('2'))
  .then(() => console.log('3'))
  .then(() => console.log('4'))
  .then(() => console.log('5'));`),
    ).toEqual(['1', 'dentro', '2', '3', 'fuera', '4', '5']);
  });

  it('una función `async` en un `then` da su propia promesa, y la que venga detrás la espera', () => {
    expect(
      escrito(`Promise.resolve().then(async () => {}).then(() => console.log('detrás'));
Promise.resolve()
  .then(() => console.log('1'))
  .then(() => console.log('2'))
  .then(() => console.log('3'))
  .then(() => console.log('4'));`),
    ).toEqual(['1', '2', '3', 'detrás', '4']);
  });

  it('una función que llama a otra no sigue hasta que la otra acaba', () => {
    expect(
      escrito(`function f() {
  console.log('dentro');
}
console.log('antes');
f();
console.log('después');`),
    ).toEqual(['antes', 'dentro', 'después']);
  });

  it('también se puede esperar fuera de las funciones', () => {
    expect(
      escrito(`Promise.resolve().then(() => console.log('uno'));
await null;
console.log('dos');`),
    ).toEqual(['uno', 'dos']);
  });
});

describe('el tiempo', () => {
  it('suena antes el que antes vence, y entre iguales, el que se puso primero', () => {
    expect(
      escrito(`setTimeout(() => console.log('20'), 20);
setTimeout(() => console.log('1'), 1);
setTimeout(() => console.log('0'), 0);`),
    ).toEqual(['1', '0', '20']);
  });

  it('solo pasa cuando no queda nada que hacer', () => {
    const estados = historia(`setTimeout(() => console.log('a'), 30);
Promise.resolve().then(() => setTimeout(() => console.log('b'), 5));`);
    expect(estados.map(({ ahora }) => ahora)).toEqual([0, 0, 0, 0, 0, 5, 5, 30, 30]);
    expect(estados.at(-1)?.escrito).toEqual(['b', 'a']);
  });

  it('una cadena que no se acaba no lo deja pasar nunca', () => {
    const estados = historia(`function otra() {
  Promise.resolve().then(otra);
}
setTimeout(() => console.log('por fin'), 0);
otra();`);
    expect(estados).toHaveLength(PASOS + 1);
    expect(estados.at(-1)).toMatchObject({ ahora: 0, escrito: [], temporizadores: [{ vence: 1 }] });
  });
});

describe('dónde está cada cosa', () => {
  const PROGRAMA = `Promise.resolve()
  .then(() => console.log('uno'))
  .then(() => console.log('dos'));`;

  it('la de detrás espera a la de delante, y entra en la cola cuando aquella acaba', () => {
    const [antes, apuntadas, sacada, hecha] = historia(PROGRAMA);
    expect(antes).toMatchObject({ enMarcha: { clase: 'programa' }, micro: [], promesas: [] });
    expect(apuntadas).toMatchObject({
      enMarcha: null,
      micro: [{ clase: 'then', funcion: 1 }],
      promesas: [{ esperan: [{ clase: 'then', funcion: 2 }] }],
    });
    expect(sacada).toMatchObject({ enMarcha: { funcion: 1 }, micro: [] });
    expect(hecha).toMatchObject({ enMarcha: null, micro: [{ funcion: 2 }], promesas: [], escrito: ['uno'] });
  });

  it('cada tarea guarda su número desde que se apunta hasta que acaba', () => {
    const [, apuntadas, sacada] = historia(PROGRAMA);
    expect(sacada?.enMarcha?.id).toBe(apuntadas?.micro[0]?.id);
  });

  it('una promesa que ya no mira nadie no se guarda', () => {
    const sinFin = historia(`async function f() {
  await null;
}
function otra() {
  f().then(otra);
}
otra();`);
    expect(Math.max(...sinFin.map(({ promesas }) => promesas.length))).toBeLessThanOrEqual(2);
  });

  it('un programa que no se entiende no llega a empezar', () => {
    expect(arrancar('esto no')).toEqual(arrancar(''));
    expect(queToca(arrancar('esto no'))).toBeNull();
  });
});
