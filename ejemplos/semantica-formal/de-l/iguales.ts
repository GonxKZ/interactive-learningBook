// node iguales.ts cuántos
// Los mismos programas, con las reglas de paso grande y con las de paso pequeño.
import type { Nodo } from './arbol.ts';
import { Azar, programaAlAzar } from './azar.ts';
import { seguidas, Para, VACIO } from './grande.ts';
import { empieza, paso } from './pequeno.ts';

type Final = { acaba: string; variables: string };
const variables = (
  entorno: Map<string, number>,
  almacen: Map<number, Nodo>,
) =>
  [...entorno].map(([n, c]) => `${n}=${almacen.get(c)?.texto}`).join(' ');

// region: los-dos
function conGrande(programa: Nodo[]): Final {
  try {
    const { entorno, almacen, salida } =
      seguidas(programa, VACIO).at(-1)?.da ?? VACIO;
    return {
      acaba: salida.join(' '),
      variables: variables(entorno, almacen),
    };
  } catch (e) {
    if (!(e instanceof Para)) throw e;
    return { acaba: e.fallo, variables: '' };
  }
}
function conPequeno(programa: Nodo[]): Final {
  const estado = empieza(programa);
  while (estado.resto.length > 0) {
    const dado = paso(estado);
    if (dado === undefined) return { acaba: 'atascado', variables: '' };
    if (dado.fallo !== undefined)
      return { acaba: dado.fallo, variables: '' };
  }
  const { entorno, almacen, salida } = estado;
  return {
    acaba: salida.join(' '),
    variables: variables(entorno, almacen),
  };
}
// endregion

const cuantos = Number(process.argv[2]);
const z = new Azar(1969);
const veces = new Map<string, number>();
let distintos = 0;
for (let i = 0; i < cuantos; i += 1) {
  const programa = programaAlAzar(z);
  const [uno, otro] = [conGrande(programa), conPequeno(programa)];
  if (uno.acaba !== otro.acaba || uno.variables !== otro.variables)
    distintos += 1;
  const clase = uno.variables === '' ? uno.acaba : 'llegan al final';
  veces.set(clase, (veces.get(clase) ?? 0) + 1);
}
for (const [clase, n] of [...veces].toSorted(([, a], [, b]) => b - a))
  console.log(`${clase.padEnd(20)}${n}`);
console.log(`\ndan algo distinto: ${distintos}`);
