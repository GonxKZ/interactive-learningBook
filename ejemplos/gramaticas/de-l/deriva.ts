// node deriva.ts gramatica.ebnf 'cuenta'   dos derivaciones del mismo árbol
import { readFileSync } from 'node:fs';
import { arbolesDe, dibuja, type Nodo } from './arboles.ts';
import { leerEbnf } from './ebnf.ts';

const [archivo = '', cuenta = ''] = process.argv.slice(2);
const { arboles } = arbolesDe(
  leerEbnf(readFileSync(archivo, 'utf8')),
  'expresion',
  (cuenta.match(/\d+|\S/g) ?? []).map((texto) => ({
    clase: /\d/.test(texto) ? 'NUMERO' : 'SIGNO',
    texto,
  })),
);

// region: deriva
/** Cambia un nombre por lo que tiene debajo hasta que no quedan. */
function* deriva(arbol: Nodo, cual: 'primero' | 'último') {
  let frase: (Nodo | string)[] = [arbol];
  for (;;) {
    yield frase
      .map((x) => (typeof x === 'string' ? x : x.regla))
      .join(' ');
    const sinCambiar = (x: Nodo | string) => typeof x !== 'string';
    const i =
      cual === 'primero'
        ? frase.findIndex(sinCambiar)
        : frase.findLastIndex(sinCambiar);
    const nodo = frase[i];
    if (nodo === undefined || typeof nodo === 'string') return;
    frase = frase.toSpliced(i, 1, ...nodo.hijos);
  }
}
// endregion

const [arbol] = arboles;
if (arbol === undefined) throw new Error('no sale de esa gramática');
for (const cual of ['primero', 'último'] as const)
  console.log(
    `el ${cual}\n  ${[...deriva(arbol, cual)].join('\n  → ')}\n`,
  );
console.log(dibuja(arbol));
