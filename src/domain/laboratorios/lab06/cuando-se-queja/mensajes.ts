/**
 * Lo que dice cada compilador, copiado de lo que escribieron GCC 15.2.0, `rustc` 1.98.1, `javac` 21.0.13.1,
 * `tsc` 6.0.3, Node 24.21.0 y Python 3.14.4. El contraste compara cada mensaje con los que hay en
 * `pruebas/lab06/cuando-se-queja/medidas.json`.
 */
import { nombreDeTipo } from './codigo.ts';
import type { Queja } from './reglas.ts';
import { pedidas } from './tipos.ts';
import type { Configuracion, Lenguaje, Operacion, Peticion } from './tipos.ts';

export interface Mensaje {
  /** El primer error, sin el archivo ni la línea. Los puntos suspensivos saltan un trozo. */
  readonly texto: string;
  /** Cuántas líneas ocupa todo lo que escribió. */
  readonly largo: number;
}

/** El primer error según lo que falte. Comparar va antes, porque está en una línea anterior. */
type Textos = Readonly<Record<Operacion, (tipo: string, pide: Peticion) => string>>;
/** Lo que ocupa todo, según lo que falte. No están los casos que no se pueden dar. */
type Largos = Readonly<Partial<Record<Operacion | 'las-dos', number>>>;

interface Dice {
  readonly textos: Textos;
  readonly largos: Largos;
}

const DENTRO_EN_CPP: Dice = {
  textos: {
    comparar: (tipo) => `error: no match for 'operator>' (operand types are '${tipo}' and '${tipo}')`,
    mostrar: (tipo) => `error: 'struct ${tipo}' has no member named 'mostrar'`,
  },
  largos: { mostrar: 7, 'las-dos': 13 },
};

const DENTRO: Readonly<Record<Lenguaje, Dice>> = {
  cpp: DENTRO_EN_CPP,
  conceptos: DENTRO_EN_CPP,
  rust: {
    textos: {
      comparar: () => 'error[E0369]: binary operation `>` cannot be applied to type `T`',
      mostrar: () =>
        'error[E0599]: no method named `mostrar` found for type parameter `T` in the current scope',
    },
    largos: { comparar: 29, mostrar: 18, 'las-dos': 45 },
  },
  java: {
    textos: {
      comparar: () => 'error: cannot find symbol … symbol: method compareTo(T)',
      mostrar: () => 'error: cannot find symbol … symbol: method mostrar()',
    },
    largos: { comparar: 15, mostrar: 8, 'las-dos': 22 },
  },
  typescript: {
    textos: {
      comparar: () => "error TS2339: Property 'comparar' does not exist on type 'T'.",
      mostrar: () => "error TS2339: Property 'mostrar' does not exist on type 'T'.",
    },
    largos: { comparar: 2, mostrar: 1, 'las-dos': 3 },
  },
  python: {
    textos: {
      comparar: (tipo) => `TypeError: '>' not supported between instances of '${tipo}' and '${tipo}'`,
      mostrar: (tipo) => `AttributeError: '${tipo}' object has no attribute 'mostrar'`,
    },
    largos: { comparar: 8, mostrar: 8 },
  },
};

/** Lo que se dice al ejecutar, donde no es el mismo programa el que compila y el que ejecuta. */
const AL_EJECUTAR: Readonly<Partial<Record<Lenguaje, Dice>>> = {
  typescript: {
    textos: {
      comparar: () => 'TypeError: a.comparar is not a function',
      mostrar: () => 'TypeError: a.mostrar is not a function',
    },
    largos: { comparar: 12, mostrar: 12 },
  },
};

const noLeVale = (tipo: string, pide: Peticion): string => {
  const pedido = pedidas(pide).map((una) => (una === 'comparar' ? `Comparable<${tipo}>` : 'Mostrable'));
  return `error TS2345: Argument of type '${tipo}' is not assignable to parameter of type '${pedido.join(' & ')}'.`;
};
const noEncaja = (): string =>
  'error: method mayor in class Caso cannot be applied to given types; … reason: inference variable T has incompatible bounds';
const sinCandidata = (tipo: string, falla: string): string =>
  `error: no matching function for call to 'mayor(${tipo}, ${tipo})' … the required expression '${falla}' is invalid`;

/** Solo los que comprueban lo que se pide. */
const EN_LA_LLAMADA: Readonly<Partial<Record<Lenguaje, Dice>>> = {
  conceptos: {
    textos: {
      comparar: (tipo) => sinCandidata(tipo, '(a > b)'),
      mostrar: (tipo) => sinCandidata(tipo, 'a.mostrar()'),
    },
    largos: { comparar: 20, mostrar: 20, 'las-dos': 20 },
  },
  rust: {
    textos: {
      comparar: (tipo) => `error[E0277]: can't compare \`${tipo}\` with \`${tipo}\``,
      mostrar: (tipo) => `error[E0277]: the trait bound \`${tipo}: Mostrable\` is not satisfied`,
    },
    largos: { mostrar: 25, 'las-dos': 43 },
  },
  java: { textos: { comparar: noEncaja, mostrar: noEncaja }, largos: { mostrar: 11, 'las-dos': 11 } },
  typescript: {
    textos: { comparar: noLeVale, mostrar: noLeVale },
    largos: { comparar: 3, mostrar: 3, 'las-dos': 3 },
  },
};

/** El mensaje entre comillas. Los corchetes se escapan, porque en los textos del libro abren un enlace. */
export const citar = ({ texto }: Mensaje): string =>
  `«${texto.replace(/\.$/u, '').replaceAll(/[[\]]/gu, '\\$&')}»`;

const loQueDice = (lenguaje: Lenguaje, { momento, donde }: Queja): Dice => {
  const aparte = momento === 'ejecutar' ? AL_EJECUTAR : donde === 'llamada' ? EN_LA_LLAMADA : {};
  return aparte[lenguaje] ?? DENTRO[lenguaje];
};

export function mensajeDe(lenguaje: Lenguaje, { tipo, pide }: Configuracion, queja: Queja): Mensaje {
  const { textos, largos } = loQueDice(lenguaje, queja);
  const { falta } = queja;
  const [primera] = falta;
  return {
    texto: textos[primera](nombreDeTipo(tipo), pide),
    largo: largos[falta.length === 1 ? primera : 'las-dos'] ?? 0,
  };
}
