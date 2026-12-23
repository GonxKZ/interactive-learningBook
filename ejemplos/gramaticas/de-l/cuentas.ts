// node cuentas.ts gramatica.ebnf 'cuenta' …   sus árboles y lo que valen
import { readFileSync } from 'node:fs';
import { arbolesDe, dibuja, type Nodo } from './arboles.ts';
import { leerEbnf } from './ebnf.ts';

const CUENTAS = new Map<string, (a: number, b: number) => number>([
  ['+', (a, b) => a + b],
  ['-', (a, b) => a - b],
  ['*', (a, b) => a * b],
  ['/', (a, b) => a / b],
  ['^', (a, b) => a ** b],
]);
const signo = ({ regla, hijos }: Nodo) =>
  regla === 'operador' ? String(hijos[0]) : undefined;

// region: vale
/** Calcula los hijos y después el padre, sea el árbol que sea. */
function vale(nodo: Nodo): number {
  const partes = nodo.hijos
    .map((h) => (typeof h === 'string' ? h : (signo(h) ?? vale(h))))
    .filter((h) => h !== '(' && h !== ')');
  if (partes[0] === '-') return -Number(partes[1]);
  let total = Number(partes[0]);
  for (let i = 1; i < partes.length; i += 2) {
    const cuenta = CUENTAS.get(String(partes[i]));
    total = cuenta?.(total, Number(partes[i + 1])) ?? NaN;
  }
  return total;
}
// endregion

const [archivo = '', ...cuentas] = process.argv.slice(2);
const gramatica = leerEbnf(readFileSync(archivo, 'utf8'));
for (const cuenta of cuentas) {
  const fichas = (cuenta.match(/\d+|\S/g) ?? []).map((texto) => ({
    clase: /\d/.test(texto) ? 'NUMERO' : 'SIGNO',
    texto,
  }));
  const { cuantos, arboles } = arbolesDe(gramatica, 'expresion', fichas);
  console.log(`${cuenta}   árboles: ${cuantos}`);
  if (cuentas.length === 1)
    for (const arbol of arboles)
      console.log(`\n${dibuja(arbol)}\nvale ${vale(arbol)}`);
}
