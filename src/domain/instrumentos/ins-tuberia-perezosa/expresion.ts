/** Las cuentas que caben en una lambda de Java, con los enteros de 32 bits y los textos. */
import { fallar } from './fichas.ts';
import type { Cinta } from './fichas.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';

export type Valor = number | string;
export type Tipo = 'int' | 'String' | 'boolean';

type Nodo =
  | { readonly clase: 'valor'; readonly valor: Valor }
  | { readonly clase: 'elemento' }
  | { readonly clase: 'largo'; readonly de: Nodo }
  | { readonly clase: 'negar' | 'cambiar-de-signo'; readonly de: Nodo }
  | { readonly clase: 'cuenta'; readonly signo: string; readonly uno: Nodo; readonly otro: Nodo };

export interface Expresion {
  readonly nodo: Nodo;
  readonly tipo: Tipo;
}

/* — Leerla ——————————————————————————————————————————————————————————————— */

/** De lo que menos ata a lo que más. */
const NIVELES: readonly (readonly string[])[] = [
  ['||'],
  ['&&'],
  ['==', '!='],
  ['<', '<=', '>', '>='],
  ['+', '-'],
  ['*', '/', '%'],
];

interface Elemento {
  readonly nombre: string;
  readonly tipo: 'int' | 'String';
}

/** El tipo de una cuenta, o el aviso de que no se puede hacer. */
function tipoDe(signo: string, uno: Tipo, otro: Tipo): Tipo {
  const logico = signo === '&&' || signo === '||';
  if (signo === '+' && (uno === 'String' || otro === 'String')) return 'String';
  const quiere: Tipo = logico ? 'boolean' : 'int';
  for (const tipo of [uno, otro])
    if (tipo !== quiere)
      fallar(
        `No se puede hacer \`${signo}\` con ${tipo === 'String' ? 'un texto' : tipo === 'int' ? 'un número' : 'un sí o no'}.`,
      );
  return logico || ['==', '!=', '<', '<=', '>', '>='].includes(signo) ? 'boolean' : 'int';
}

function leerSuelta(cinta: Cinta, elemento: Elemento): Expresion {
  if (cinta.sigue('!')) {
    const { nodo, tipo } = leerSuelta(cinta, elemento);
    if (tipo !== 'boolean') fallar('`!` se pone delante de una comparación.');
    return { nodo: { clase: 'negar', de: nodo }, tipo };
  }
  if (cinta.sigue('-')) {
    const { nodo, tipo } = leerSuelta(cinta, elemento);
    if (tipo !== 'int') fallar('`-` se pone delante de un número.');
    return { nodo: { clase: 'cambiar-de-signo', de: nodo }, tipo };
  }
  const dentro = leerAtomo(cinta, elemento);
  if (!cinta.es('.') || !cinta.es('length', 1)) return dentro;
  cinta.sigue('.', 'length');
  cinta.pide('(');
  cinta.pide(')');
  if (dentro.tipo !== 'String') fallar('Solo un texto tiene `length()`.');
  return { nodo: { clase: 'largo', de: dentro.nodo }, tipo: 'int' };
}

function leerAtomo(cinta: Cinta, elemento: Elemento): Expresion {
  if (cinta.sigue('(')) {
    const dentro = leerNivel(cinta, elemento, 0);
    cinta.pide(')');
    return dentro;
  }
  const { clase, valor } = cinta.coge();
  if (clase === 'numero') return { nodo: { clase: 'valor', valor: Number(valor) | 0 }, tipo: 'int' };
  if (clase === 'texto') return { nodo: { clase: 'valor', valor }, tipo: 'String' };
  if (clase === 'signo') return fallar(`Aquí sobra ${citarCodigo(valor)}.`);
  return valor === elemento.nombre
    ? { nodo: { clase: 'elemento' }, tipo: elemento.tipo }
    : fallar(`No se sabe qué es \`${valor}\`. El elemento se llama \`${elemento.nombre}\`.`);
}

function leerNivel(cinta: Cinta, elemento: Elemento, nivel: number): Expresion {
  const signos = NIVELES[nivel];
  if (signos === undefined) return leerSuelta(cinta, elemento);
  let uno = leerNivel(cinta, elemento, nivel + 1);
  for (;;) {
    const signo = signos.find((cual) => cinta.es(cual));
    if (signo === undefined) return uno;
    cinta.sigue(signo);
    const otro = leerNivel(cinta, elemento, nivel + 1);
    uno = {
      tipo: tipoDe(signo, uno.tipo, otro.tipo),
      nodo: { clase: 'cuenta', signo, uno: uno.nodo, otro: otro.nodo },
    };
  }
}

/** `n -> …`, con el tipo de lo que le llega. */
export function leerLambda(cinta: Cinta, tipo: 'int' | 'String', ejemplo: string): Expresion {
  const conParentesis = cinta.es('(') && cinta.es(')', 2) && cinta.es('->', 3);
  if (conParentesis) cinta.sigue('(');
  if (cinta.mira()?.clase !== 'nombre' || !cinta.es('->', conParentesis ? 2 : 1))
    fallar(`Aquí va una función, como \`${ejemplo}\`.`);
  const nombre = cinta.coge().valor;
  if (conParentesis) cinta.sigue(')');
  cinta.sigue('->');
  return leerNivel(cinta, { nombre, tipo }, 0);
}

/* — Hacerla ——————————————————————————————————————————————————————————————— */

/** Una cuenta entre enteros, que da la vuelta al pasarse. `null` si divide por cero. */
function entreEnteros(signo: string, uno: number, otro: number): number | boolean | null {
  switch (signo) {
    case '+':
      return (uno + otro) | 0;
    case '-':
      return (uno - otro) | 0;
    case '*':
      return Math.imul(uno, otro);
    case '/':
      return otro === 0 ? null : Math.trunc(uno / otro) | 0;
    case '%':
      return otro === 0 ? null : (uno % otro) | 0;
    case '<':
      return uno < otro;
    case '<=':
      return uno <= otro;
    case '>':
      return uno > otro;
    case '>=':
      return uno >= otro;
    case '==':
      return uno === otro;
    default:
      return uno !== otro;
  }
}

function hacer(nodo: Nodo, elemento: Valor): Valor | boolean | null {
  switch (nodo.clase) {
    case 'valor':
      return nodo.valor;
    case 'elemento':
      return elemento;
    case 'largo': {
      const de = hacer(nodo.de, elemento);
      return typeof de === 'string' ? de.length : null;
    }
    case 'negar': {
      const de = hacer(nodo.de, elemento);
      return de === null ? null : de === false;
    }
    case 'cambiar-de-signo': {
      const de = hacer(nodo.de, elemento);
      return typeof de === 'number' ? -de | 0 : null;
    }
    case 'cuenta': {
      const { signo } = nodo;
      const uno = hacer(nodo.uno, elemento);
      // `&&` y `||` no miran el segundo si con el primero ya se sabe.
      if (uno === null || (signo === '&&' && uno === false) || (signo === '||' && uno === true)) return uno;
      const otro = hacer(nodo.otro, elemento);
      if (otro === null || signo === '&&' || signo === '||') return otro;
      return typeof uno === 'number' && typeof otro === 'number'
        ? entreEnteros(signo, uno, otro)
        : `${String(uno)}${String(otro)}`;
    }
  }
}

/** Lo que da con un elemento. `null`, si divide por cero. */
export const evaluar = ({ nodo }: Expresion, elemento: Valor): Valor | boolean | null =>
  hacer(nodo, elemento);
