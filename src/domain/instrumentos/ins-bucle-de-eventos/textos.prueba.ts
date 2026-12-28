import { describe, expect, it } from 'vitest';
import { arrancar, darPaso, queToca } from './bucle.ts';
import type { Estado } from './bucle.ts';
import { breveDe, contar, loQueToca, nombrar } from './textos.ts';

/** Lo que se cuenta en cada paso de un programa. */
function relato(programa: string): readonly string[] {
  const dichos: string[] = [];
  let estado = arrancar(programa);
  while (queToca(estado) !== null) {
    const { hechos, estado: despues } = darPaso(estado);
    dichos.push(contar(estado, hechos, despues));
    estado = despues;
  }
  return dichos;
}
function tras(programa: string, pasos: number): Estado {
  let estado = arrancar(programa);
  for (let van = 0; van < pasos; van += 1) estado = darPaso(estado).estado;
  return estado;
}

const TRES = `setTimeout(() => console.log('uno'), 0);
Promise.resolve()
  .then(() => console.log('dos'))
  .then(() => console.log('tres'));
console.log('cuatro');`;

describe('cada paso se cuenta en una o dos frases', () => {
  it('con promesas y un temporizador', () => {
    expect(relato(TRES)).toEqual([
      'Apunta la función de la línea 1 para dentro de 1 ms y sigue.',
      'La promesa ya está cumplida, así que la función de la línea 3 va a la cola de microtareas. La función de la línea 4 espera a que acabe esa.',
      'Escribe «cuatro». El programa ha llegado al final.',
      'Sale la función de la línea 3, que es la primera de la cola.',
      'Escribe «dos». Al acabar, la función de la línea 4 entra en la cola.',
      'Sale la función de la línea 4, que es la primera de la cola.',
      'Escribe «tres».',
      'La cola de microtareas está vacía. Pasa 1 ms y suena el temporizador de la línea 1.',
      'Escribe «uno». No queda nada en ninguna cola, y aquí acaba todo.',
    ]);
  });

  it('con funciones `async`', () => {
    expect(
      relato(`async function f() {
  await g();
  console.log('f');
}
async function g() {
  await null;
}
f().then(() => {});`),
    ).toEqual([
      'Entra en `f`.',
      'Entra en `g`.',
      '`g` se para, y lo que le queda va a la cola de microtareas. `f` se para hasta que acabe `g`. La función de la línea 8 espera a que acabe `f`. El programa ha llegado al final.',
      'Sale lo que queda de `g`, que es lo primero de la cola. Al acabar, lo que queda de `f` entra en la cola.',
      'Sale lo que queda de `f`, que es lo primero de la cola.',
      'Escribe «f». Al acabar, la función de la línea 8 entra en la cola.',
      'Sale la función de la línea 8, que es la primera de la cola. No queda nada en ninguna cola, y aquí acaba todo.',
    ]);
  });

  it('cuando una función devuelve una promesa', () => {
    expect(
      relato(`async function f() {}
Promise.resolve().then(f).then(() => {});`),
    ).toEqual([
      'La promesa ya está cumplida, así que `f` va a la cola de microtareas. La función de la línea 2 espera a que acabe esa. El programa ha llegado al final.',
      'Sale `f`, que es la primera de la cola. Ha dado otra promesa, y enlazarla va a la cola.',
      'Sale el enlace entre dos promesas, que es lo primero de la cola. La segunda ya está cumplida, y avisar a la primera va a la cola.',
      'Sale el aviso a una promesa, que es lo primero de la cola. Al acabar, la función de la línea 2 entra en la cola.',
      'Sale la función de la línea 2, que es la primera de la cola. No queda nada en ninguna cola, y aquí acaba todo.',
    ]);
  });

  it('si ya no queda nada, lo dice', () => {
    const final = tras(`console.log('a');`, 1);
    expect(contar(final, darPaso(final).hechos, final)).toBe(
      'Ya no queda nada que hacer. Cambia el programa y vuelve a empezar.',
    );
  });
});

describe('dos tareas distintas no se llaman igual', () => {
  const enCola = (estado: Estado): readonly string[] => estado.micro.map((tarea) => nombrar(estado, tarea));

  it('se dice lo que se le ha dado a la función', () => {
    const dos = `async function f(quien) {\n  await null;\n}\nf('Ana');\nf('Luis');`;
    expect(enCola(tras(dos, 4))).toEqual(["lo que queda de `f('Ana')`", "lo que queda de `f('Luis')`"]);
  });

  it('y si es lo mismo, qué vez es', () => {
    const otra = `function otra() {\n  Promise.resolve().then(otra);\n}\notra();`;
    expect(enCola(tras(otra, 2))).toEqual(['`otra`']);
    expect(enCola(tras(otra, 4))).toEqual(['`otra`, la 2.ª vez']);
  });

  it('una función que se para otra vez es la misma tarea', () => {
    const para = `async function f() {\n  await null;\n  await null;\n}\nf();`;
    const [primera, segunda] = [tras(para, 2), tras(para, 4)];
    expect(enCola(segunda)).toEqual(['lo que queda de `f`']);
    expect(segunda.micro[0]?.id).toBe(primera.micro[0]?.id);
  });
});

describe('lo que se va a hacer', () => {
  it('nombra la línea, la cola o el tiempo', () => {
    const dichos: (string | null)[] = [];
    let estado = arrancar(TRES);
    for (let van = 0; van < 10; van += 1) {
      dichos.push(loQueToca(estado));
      estado = darPaso(estado).estado;
    }
    expect(dichos).toEqual([
      'Ejecutar la línea 1',
      'Ejecutar la línea 2',
      'Ejecutar la línea 5',
      'Sacar la primera microtarea',
      'Ejecutar la línea 3',
      'Sacar la primera microtarea',
      'Ejecutar la línea 4',
      'Esperar al temporizador',
      'Ejecutar la línea 1',
      'Seguir',
    ]);
  });

  it('un temporizador que ya ha vencido no se espera', () => {
    const dos = `setTimeout(() => {}, 0);\nsetTimeout(() => {}, 0);`;
    expect(loQueToca(tras(dos, 3))).toBe('Sacar el temporizador siguiente');
  });
});

it.each([
  [`setTimeout(() => console.log('uno', 'dos'), 0);`, `'uno dos'`],
  [`function f() {}\nsetTimeout(() => f(), 0);`, 'f()'],
  [`setTimeout(() => {}, 0);`, 'nada'],
  [`setTimeout(() => setTimeout(() => {}, 0), 0);`, 'setTimeout'],
  [`setTimeout(() => Promise.resolve().then(() => {}), 0);`, 'then'],
  [`setTimeout(async () => { await null; }, 0);`, 'await'],
])('%j se resume en lo primero que va a hacer: %s', (programa, breve) => {
  const estado = tras(programa, 1);
  const [tarea] = estado.temporizadores;
  expect(tarea === undefined ? null : breveDe(estado, tarea)).toBe(breve);
});
