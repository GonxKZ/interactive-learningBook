/** Lo que promete una bolsa, lo que añade una pila, y cuatro cosas que se pueden dar en su lugar. */

export type Tipo = 'bolsa' | 'pila';
export type Candidato = 'pila' | 'cola' | 'conjunto' | 'creciente';

export type Operacion = { readonly tipo: 'mete'; readonly numero: number } | { readonly tipo: 'saca' };

/** Un objeto por dentro. Quien lo usa solo ve lo que le contestan. */
export interface Objeto {
  readonly dentro: readonly number[];
  readonly tope: number;
}

export interface Respuesta {
  readonly objeto: Objeto;
  /** Lo que devuelve `saca`. */
  readonly da: number | null;
}

export const TOPE = 3;

const NOMBRES: Readonly<Record<Candidato, string>> = {
  pila: 'una pila',
  cola: 'una cola',
  conjunto: 'un conjunto, que no guarda repetidos',
  creciente: 'una bolsa elástica, que se ensancha cuando se llena',
};
export const nombreDe = (candidato: Candidato): string => NOMBRES[candidato];

export function hacer(candidato: Candidato, { dentro, tope }: Objeto, operacion: Operacion): Respuesta {
  if (operacion.tipo === 'mete') {
    if (candidato === 'conjunto' && dentro.includes(operacion.numero))
      return { objeto: { dentro, tope }, da: null };
    const mas = [...dentro, operacion.numero];
    return {
      objeto: { dentro: mas, tope: candidato === 'creciente' && mas.length === tope ? 2 * tope : tope },
      da: null,
    };
  }
  return candidato === 'cola'
    ? { objeto: { dentro: dentro.slice(1), tope }, da: dentro[0] ?? null }
    : { objeto: { dentro: dentro.slice(0, -1), tope }, da: dentro.at(-1) ?? null };
}

/** Quien usa una bolsa no mete si está llena ni saca si está vacía. */
export const procede = ({ dentro, tope }: Objeto, operacion: Operacion): boolean =>
  operacion.tipo === 'mete' ? dentro.length < tope : dentro.length > 0;

/** Un paso de la historia, visto desde fuera: lo que se pidió, lo que había, lo que hay y lo que contestó. */
export interface Momento {
  readonly operacion: Operacion;
  readonly antes: Objeto;
  readonly ahora: Objeto;
  readonly da: number | null;
  /** Lo que se ha metido y no se ha sacado, en orden. */
  readonly metidos: readonly number[];
}

export type IdPromesa = 'una-mas' | 'de-las-de-dentro' | 'no-pasa-del-tope' | 'mismo-tope' | 'la-ultima';

export interface Promesa {
  readonly id: IdPromesa;
  readonly texto: string;
  readonly seCumple: (momento: Momento) => boolean;
}

const DE_LA_BOLSA: readonly Promesa[] = [
  {
    id: 'una-mas',
    texto: 'Después de meter hay uno más',
    seCumple: ({ operacion, antes, ahora }) =>
      operacion.tipo === 'saca' || ahora.dentro.length === antes.dentro.length + 1,
  },
  {
    id: 'de-las-de-dentro',
    texto: 'Al sacar sale uno de los que había, y queda uno menos',
    seCumple: ({ operacion, antes, ahora, da }) =>
      operacion.tipo === 'mete' ||
      (da !== null && antes.dentro.includes(da) && ahora.dentro.length === antes.dentro.length - 1),
  },
  {
    id: 'no-pasa-del-tope',
    texto: 'No hay más de los que caben',
    seCumple: ({ ahora }) => ahora.dentro.length <= ahora.tope,
  },
  {
    id: 'mismo-tope',
    texto: 'Lo que cabe no cambia nunca',
    seCumple: ({ antes, ahora }) => antes.tope === ahora.tope,
  },
];

const DE_LA_PILA: readonly Promesa[] = [
  ...DE_LA_BOLSA,
  {
    id: 'la-ultima',
    texto: 'Al sacar sale el último que se metió',
    seCumple: ({ operacion, da, metidos }) => operacion.tipo === 'mete' || da === (metidos.at(-1) ?? null),
  },
];

export const PROMESAS: Readonly<Record<Tipo, readonly Promesa[]>> = { bolsa: DE_LA_BOLSA, pila: DE_LA_PILA };

/** Quita de lo metido lo que acaba de salir, empezando por el final. */
export function sin(metidos: readonly number[], numero: number | null): readonly number[] {
  const cual = numero === null ? -1 : metidos.lastIndexOf(numero);
  return cual === -1 ? metidos : metidos.filter((_, lugar) => lugar !== cual);
}
