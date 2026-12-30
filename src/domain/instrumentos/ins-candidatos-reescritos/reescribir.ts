/**
 * Las maneras de escribir una comparación que prueba el compilador, y quién acaba contestando. La clase es `Altura`, sus
 * operadores son miembros y se puede construir con un `int`.
 */

/** Los operadores que puede tener la clase. */
export const FUNCIONES = ['==', '!=', '<', '<=>'] as const;
export type Funcion = (typeof FUNCIONES)[number];
export const OPERADORES = ['==', '!=', '<', '<=', '>', '>='] as const;
export type Operador = (typeof OPERADORES)[number];

/** `a` son 10 metros, `b` son 20, y el 15 es un `int`. */
export type Operando = 'a' | 'b' | '15';
export const ALTURAS: Readonly<Record<Operando, number>> = { a: 10, b: 20, '15': 15 };

export interface Pregunta {
  readonly tiene: readonly Funcion[];
  readonly operador: Operador;
  readonly izquierda: Operando;
  readonly derecha: Operando;
}

export interface Forma {
  /** Como se ha escrito, con otro operador, o además con los operandos cambiados de sitio. */
  readonly que: 'escrita' | 'reescrita' | 'al-reves';
  /** A qué operador llamaría, y con quién a cada lado. */
  readonly llama: Operador | '<=>';
  readonly izquierda: Operando;
  readonly derecha: Operando;
}

export function formasDe({ operador, izquierda, derecha }: Pregunta): readonly Forma[] {
  const otro = operador === '==' || operador === '!=' ? '==' : '<=>';
  return [
    { que: 'escrita', llama: operador, izquierda, derecha },
    ...(operador === '==' ? [] : [{ que: 'reescrita', llama: otro, izquierda, derecha } as const]),
    { que: 'al-reves', llama: otro, izquierda: derecha, derecha: izquierda },
  ];
}

export function escribirForma({ que, llama, izquierda, derecha }: Forma, operador: Operador): string {
  const llamada = `${izquierda} ${llama} ${derecha}`;
  if (que === 'escrita' || operador === '==') return llamada;
  if (operador === '!=') return `!(${llamada})`;
  return que === 'reescrita' ? `(${llamada}) ${operador} 0` : `0 ${operador} (${llamada})`;
}

export type Pega = 'no-la-hay' | 'no-es-altura' | 'hay-un-distinto';

const esFuncion = (operador: Forma['llama'], tiene: readonly Funcion[]): boolean =>
  tiene.some((una) => una === operador);

/** Por qué esa manera no vale, o `null` si vale. */
export function cualVale({ que, llama, izquierda }: Forma, { tiene }: Pick<Pregunta, 'tiene'>): Pega | null {
  if (izquierda === '15') return 'no-es-altura';
  if (!esFuncion(llama, tiene)) return 'no-la-hay';
  // Con un `!=` al lado que recibe lo mismo, el `==` no se usa para reescribir (§12.2.2.3, párr. 4).
  return que !== 'escrita' && llama === '==' && tiene.includes('!=') ? 'hay-un-distinto' : null;
}

export interface Respuesta {
  readonly forma: Forma;
  /** `a.operator<=>(b)`. */
  readonly llamada: string;
  readonly devuelve: 'menor' | 'igual' | 'mayor' | 'true' | 'false';
  readonly respuesta: boolean;
}

export const comparar = (operador: Operador, uno: number, otro: number): boolean => {
  switch (operador) {
    case '==':
      return uno === otro;
    case '!=':
      return uno !== otro;
    case '<':
      return uno < otro;
    case '<=':
      return uno <= otro;
    case '>':
      return uno > otro;
    case '>=':
      return uno >= otro;
  }
};

const signoDe = (uno: number, otro: number): 'menor' | 'igual' | 'mayor' =>
  uno < otro ? 'menor' : uno > otro ? 'mayor' : 'igual';
const NUMERO = { menor: -1, igual: 0, mayor: 1 } as const;

/** La primera que valga: antes la escrita que una reescrita, y antes del derecho que del revés. */
export function responder(pregunta: Pregunta): Respuesta | null {
  const { operador } = pregunta;
  const forma = formasDe(pregunta).find((una) => cualVale(una, pregunta) === null);
  if (forma === undefined) return null;
  const { que, llama, izquierda, derecha } = forma;
  const [uno, otro] = [ALTURAS[izquierda], ALTURAS[derecha]];
  const llamada = `${izquierda}.operator${llama}(${derecha})`;
  if (llama === '<=>') {
    const devuelve = signoDe(uno, otro);
    const [antes, despues] = que === 'al-reves' ? [0, NUMERO[devuelve]] : [NUMERO[devuelve], 0];
    return { forma, llamada, devuelve, respuesta: comparar(operador, antes, despues) };
  }
  const dice = comparar(llama, uno, otro);
  const respuesta = que !== 'escrita' && operador === '!=' ? !dice : dice;
  return { forma, llamada, devuelve: dice ? 'true' : 'false', respuesta };
}
