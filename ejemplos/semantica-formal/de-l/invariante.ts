// node invariante.ts archivo.l 'antes' 'invariante' 'después'
// Prueba un invariante con todos los estados de un rango pequeño.
import { readFileSync } from 'node:fs';
import type { Nodo } from './arbol.ts';
import {
  deja,
  seguidas,
  vale,
  VACIO,
  Para,
  type Sigma,
} from './grande.ts';
import { leeExpresion } from './lee.ts';
import { Lector } from './lector.ts';
import { programa } from './sentencias.ts';
import { crea, entero } from './valores.ts';

const [archivo = '', ...condiciones] = process.argv.slice(2);
const [antes, invariante, despues] = condiciones.map(leeExpresion);
const [funcion] = programa(new Lector(readFileSync(archivo, 'utf8')));
const cuerpo = funcion?.hijos.at(-1)?.hijos ?? [];
const bucle = cuerpo.find(({ clase }) => clase === 'para');
const [desde, hasta, dentro] = bucle?.hijos ?? [];
if (
  !antes ||
  !invariante ||
  !despues ||
  !bucle ||
  !desde ||
  !hasta ||
  !dentro
)
  throw new Error('faltan condiciones, o no hay un «para»');
const i = bucle.texto;
const entradas = (funcion?.hijos ?? [])
  .filter(({ clase }) => clase === 'parametro')
  .map(({ texto }) => texto);
const primeras = cuerpo.slice(0, cuerpo.indexOf(bucle));
const variables = primeras.map(({ texto }) => texto);

// region: cota
/** Lo que hay en un árbol, con sus ramas. */
const todo = (nodo: Nodo): Nodo[] => [nodo, ...nodo.hijos.flatMap(todo)];

// La cota se calcula al entrar. Si el cuerpo la cambia, `I[m/i]` hablaría
// de otra, y la regla no vale.
const enLasCotas = [desde, hasta].flatMap(todo);
const cambia = todo(dentro).find(
  ({ clase, texto }) =>
    clase === 'asigna' &&
    enLasCotas.some((n) => n.clase === 'nombre' && n.texto === texto),
);
if (cambia) {
  console.log(`la regla no vale: el cuerpo cambia «${cambia.texto}»`);
  process.exit(0);
}
// endregion

/** Todos los estados con esas variables, de los más pequeños a los mayores. */
type Punto = Record<string, number>;
function puntos(nombres: string[], menor: number, mayor: number): Punto[] {
  const valores = Array.from(
    { length: mayor - menor + 1 },
    (_, k) => menor + k,
  );
  let todos: Punto[] = [{}];
  for (const nombre of nombres)
    todos = todos.flatMap((p) =>
      valores.map((v) => ({ ...p, [nombre]: v })),
    );
  const tamano = (p: Punto) =>
    Object.values(p).reduce((suma, v) => suma + Math.abs(v), 0);
  return todos.toSorted((a, b) => tamano(a) - tamano(b));
}
const estado = (p: Punto): Sigma =>
  seguidas(
    Object.entries(p).map(([n, v]) => crea('var', n, entero(BigInt(v)))),
    VACIO,
  ).at(-1)?.da ?? VACIO;
const cumple = (c: Nodo, s: Sigma) => vale(c, s).da.texto === 'cierto';
const con = (s: Sigma, valor: Nodo) => deja(crea('var', i, valor), s).da;
const numero = (e: Nodo, s: Sigma) => Number(vale(e, s).da.texto);

// region: tres
/** Lo que hay que demostrar de un `para`. Da `undefined` en los estados de
 *  los que no se dice nada, porque ya no cumplían lo de antes. */
type Mira = (p: Punto) => boolean | undefined;
const obligaciones: [que: string, estados: Punto[], mira: Mira][] = [
  [
    'es verdad al empezar',
    puntos(entradas, -2, 6),
    (p) => {
      const s = estado(p);
      if (!cumple(antes, s)) return undefined;
      const listo = seguidas(primeras, s).at(-1)?.da ?? s;
      return cumple(invariante, con(listo, vale(desde, listo).da));
    },
  ],
  [
    'cada vuelta lo conserva',
    puntos([...entradas, ...variables, i], -2, 6),
    (p) => {
      const s = estado(p);
      const en = numero(crea('nombre', i), s);
      if (en < numero(desde, s) || en >= numero(hasta, s))
        return undefined;
      if (!cumple(antes, s) || !cumple(invariante, s)) return undefined;
      const fin = deja(dentro, s).da;
      return cumple(invariante, con(fin, entero(BigInt(en + 1))));
    },
  ],
  [
    'al acabar basta',
    puntos([...entradas, ...variables], -2, 6),
    (p) => {
      const s = estado(p);
      if (!cumple(antes, s) || numero(hasta, s) < numero(desde, s))
        return undefined;
      const acaba = con(s, vale(hasta, s).da);
      return cumple(invariante, acaba) ? cumple(despues, s) : undefined;
    },
  ],
];
// endregion

for (const [que, estados, mira] of obligaciones) {
  let vistos = 0;
  const malo = estados.find((p) => {
    const bien = sinParar(() => mira(p));
    if (bien !== undefined) vistos += 1;
    return bien === false;
  });
  const donde = Object.entries(malo ?? {}).map(([n, v]) => `${n}=${v}`);
  const dice = malo
    ? `no, con ${donde.join(' ')}`
    : `sí, en ${vistos} estados`;
  console.log(`${que.padEnd(26)}${dice}`);
}
/** Si el programa se para con un error, no hay nada que incumplir. */
function sinParar<T>(haz: () => T): T | undefined {
  try {
    return haz();
  } catch (e) {
    if (e instanceof Para) return undefined;
    throw e;
  }
}
