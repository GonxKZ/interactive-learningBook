/** Calcula expresiones con enteros de 32 bits, como los `int` de CUDA. */
import type {
  Atomica,
  Expresion,
  Funcion,
  Indice,
  OperadorBinario,
  OperadorUnario,
  RefDeVector,
} from './arbol.ts';

/** Lo que ve un hilo mientras calcula. */
export interface Entorno {
  /** `null` si todavía no se ha declarado. */
  readonly variables: readonly (number | null)[];
  readonly parametros: readonly number[];
  readonly indices: Readonly<Record<Indice, number>>;
  readonly leer: (vector: RefDeVector, posicion: number) => number;
  /** Cambia un elemento de una vez y devuelve lo que había. */
  readonly cambiar: (vector: RefDeVector, posicion: number, nuevo: (antes: number) => number) => number;
}

/** Una operación que en C no está definida. El modelo se para y lo dice. */
export class Averia extends Error {}

const comoEntero = (cierto: boolean): number => (cierto ? 1 : 0);

function desplazar(valor: number, bits: number, haciaLaIzquierda: boolean): number {
  if (bits < 0 || bits > 31) throw new Averia(`desplaza un \`int\` ${bits} bits`);
  return haciaLaIzquierda ? valor << bits : valor >> bits;
}

function dividir(una: number, otra: number, resto: boolean): number {
  if (otra === 0) throw new Averia('divide entre cero');
  return (resto ? una % otra : una / otra) | 0;
}

export function operar(operador: OperadorBinario, una: number, otra: number): number {
  switch (operador) {
    case '+':
      return (una + otra) | 0;
    case '-':
      return (una - otra) | 0;
    case '*':
      return Math.imul(una, otra);
    case '/':
      return dividir(una, otra, false);
    case '%':
      return dividir(una, otra, true);
    case '<<':
      return desplazar(una, otra, true);
    case '>>':
      return desplazar(una, otra, false);
    case '&':
      return una & otra;
    case '|':
      return una | otra;
    case '^':
      return una ^ otra;
    case '<':
      return comoEntero(una < otra);
    case '<=':
      return comoEntero(una <= otra);
    case '>':
      return comoEntero(una > otra);
    case '>=':
      return comoEntero(una >= otra);
    case '==':
      return comoEntero(una === otra);
    case '!=':
      return comoEntero(una !== otra);
    case '&&':
      return comoEntero(una !== 0 && otra !== 0);
    case '||':
      return comoEntero(una !== 0 || otra !== 0);
  }
}

function operarUno(operador: OperadorUnario, valor: number): number {
  if (operador === '-') return -valor | 0;
  return operador === '!' ? comoEntero(valor === 0) : ~valor;
}

function llamar(funcion: Funcion, [una = 0, otra = 0]: readonly number[]): number {
  if (funcion === 'abs') return Math.abs(una) | 0;
  return funcion === 'min' ? Math.min(una, otra) : Math.max(una, otra);
}

function trasElAtomico(cual: Atomica, antes: number, [una = 0, otra = 0]: readonly number[]): number {
  switch (cual) {
    case 'atomicAdd':
      return (antes + una) | 0;
    case 'atomicSub':
      return (antes - una) | 0;
    case 'atomicMin':
      return Math.min(antes, una);
    case 'atomicMax':
      return Math.max(antes, una);
    case 'atomicExch':
      return una;
    case 'atomicCAS':
      return antes === una ? otra : antes;
  }
}

export function evaluar(expresion: Expresion, entorno: Entorno): number {
  const calcular = (otra: Expresion): number => evaluar(otra, entorno);
  switch (expresion.tipo) {
    case 'numero':
      return expresion.valor;
    case 'variable':
      return entorno.variables[expresion.sitio] ?? 0;
    case 'parametro':
      return entorno.parametros[expresion.numero] ?? 0;
    case 'indice':
      return entorno.indices[expresion.cual];
    case 'elemento':
      return entorno.leer(expresion.vector, calcular(expresion.posicion));
    case 'unaria':
      return operarUno(expresion.operador, calcular(expresion.operando));
    case 'binaria': {
      const izquierda = calcular(expresion.izquierda);
      // La derecha de `&&` y de `||` solo se calcula si hace falta, como en C.
      if (expresion.operador === '&&' && izquierda === 0) return 0;
      if (expresion.operador === '||' && izquierda !== 0) return 1;
      return operar(expresion.operador, izquierda, calcular(expresion.derecha));
    }
    case 'eleccion':
      return calcular(calcular(expresion.condicion) === 0 ? expresion.no : expresion.si);
    case 'funcion':
      return llamar(expresion.cual, expresion.argumentos.map(calcular));
    case 'atomica': {
      const posicion = calcular(expresion.posicion);
      const argumentos = expresion.argumentos.map(calcular);
      return entorno.cambiar(expresion.vector, posicion, (antes) =>
        trasElAtomico(expresion.cual, antes, argumentos),
      );
    }
  }
}

/** Si calcularla obliga a esperar a la memoria global. */
export function leeDeLaGlobal(expresion: Expresion): boolean {
  switch (expresion.tipo) {
    case 'numero':
    case 'variable':
    case 'parametro':
    case 'indice':
      return false;
    case 'elemento':
    case 'atomica':
      return (
        expresion.vector.espacio === 'global' ||
        leeDeLaGlobal(expresion.posicion) ||
        (expresion.tipo === 'atomica' && expresion.argumentos.some(leeDeLaGlobal))
      );
    case 'unaria':
      return leeDeLaGlobal(expresion.operando);
    case 'binaria':
      return leeDeLaGlobal(expresion.izquierda) || leeDeLaGlobal(expresion.derecha);
    case 'eleccion':
      return [expresion.condicion, expresion.si, expresion.no].some(leeDeLaGlobal);
    case 'funcion':
      return expresion.argumentos.some(leeDeLaGlobal);
  }
}
