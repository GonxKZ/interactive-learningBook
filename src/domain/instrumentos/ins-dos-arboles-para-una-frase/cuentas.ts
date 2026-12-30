/** Una cuenta escrita sin paréntesis, los árboles que puede tener y lo que vale cada uno. */
import { literal } from '#dominio/texto/marcado.ts';

export const OPERADORES = ['+', '-', '*', '/'] as const;
export type Operador = (typeof OPERADORES)[number];

export interface Frase {
  readonly numeros: readonly number[];
  /** Uno menos que números: el operador `i` va entre el número `i` y el siguiente. */
  readonly operadores: readonly Operador[];
}

/** El árbol de un trozo de la frase. */
export type Arbol =
  | { readonly clase: 'numero'; readonly lugar: number }
  /** Del número `desde` al `hasta`, los dos incluidos. Falta decir qué operador va encima. */
  | { readonly clase: 'abierto'; readonly desde: number; readonly hasta: number }
  | {
      readonly clase: 'cuenta';
      readonly operador: number;
      readonly izquierda: Arbol;
      readonly derecha: Arbol;
    };

/** Con cinco operadores salen 42 árboles, y no hay donde ponerlos. */
export const MAXIMO = 4;

const esOperador = (texto: string): texto is Operador => OPERADORES.some((uno) => uno === texto);

/** Lo que ha escrito el lector, ya partido, o qué le pasa. */
export function leerFrase(texto: string): Frase | { readonly error: string } {
  const fichas = texto.match(/\d+|\S/gu) ?? [];
  const raro = fichas.find((ficha) => !/^\d+$/u.test(ficha) && !esOperador(ficha));
  if (raro !== undefined)
    return { error: `«${literal(raro)}» no cabe aquí. Solo números, \`+\`, \`-\`, \`*\` y \`/\`.` };
  const numeros = fichas.filter((_, i) => i % 2 === 0);
  const operadores = fichas.filter((_, i) => i % 2 === 1).filter(esOperador);
  if (numeros.some((uno) => !/^\d+$/u.test(uno)) || numeros.length !== operadores.length + 1)
    return { error: 'Tiene que empezar y acabar en un número, con un solo operador entre cada dos.' };
  if (operadores.length === 0) return { error: 'Con un número solo no hay nada que juntar.' };
  if (operadores.length > MAXIMO)
    return {
      error: `Con ${String(MAXIMO)} operadores hay ya ${String(cuantosArboles(MAXIMO))} árboles. No caben más.`,
    };
  if (numeros.some((uno) => uno.length > 3)) return { error: 'Los números, de tres cifras como mucho.' };
  return { numeros: numeros.map(Number), operadores };
}

export const escribirFrase = ({ numeros, operadores }: Frase): string =>
  numeros
    .map((uno, i) => `${String(uno)}${operadores[i] === undefined ? '' : ` ${operadores[i]} `}`)
    .join('');

/* — Los árboles —————————————————————————————————————————————————————————————————— */

export const trozo = (desde: number, hasta: number): Arbol =>
  desde === hasta ? { clase: 'numero', lugar: desde } : { clase: 'abierto', desde, hasta };

/** Los trozos a los que les falta su operador, de izquierda a derecha. */
export const abiertosDe = (arbol: Arbol): readonly { readonly desde: number; readonly hasta: number }[] => {
  if (arbol.clase === 'abierto') return [arbol];
  return arbol.clase === 'numero' ? [] : [...abiertosDe(arbol.izquierda), ...abiertosDe(arbol.derecha)];
};

export const estaEntero = (arbol: Arbol): boolean => abiertosDe(arbol).length === 0;

/** Pone un operador encima del trozo en el que está. Si ya tenía sitio, `null`. */
export function partir(arbol: Arbol, operador: number): Arbol | null {
  switch (arbol.clase) {
    case 'numero':
      return null;
    case 'abierto':
      return arbol.desde <= operador && operador < arbol.hasta
        ? {
            clase: 'cuenta',
            operador,
            izquierda: trozo(arbol.desde, operador),
            derecha: trozo(operador + 1, arbol.hasta),
          }
        : null;
    case 'cuenta': {
      const izquierda = partir(arbol.izquierda, operador);
      if (izquierda !== null) return { ...arbol, izquierda };
      const derecha = partir(arbol.derecha, operador);
      return derecha === null ? null : { ...arbol, derecha };
    }
  }
}

/** Todos los árboles de los números que van de `desde` a `hasta`, empezando por los que llevan encima el primero. */
export function todosLosArboles(desde: number, hasta: number): readonly Arbol[] {
  if (desde === hasta) return [{ clase: 'numero', lugar: desde }];
  return Array.from({ length: hasta - desde }, (_, i) => desde + i).flatMap((operador) =>
    todosLosArboles(desde, operador).flatMap((izquierda) =>
      todosLosArboles(operador + 1, hasta).map((derecha): Arbol => ({
        clase: 'cuenta',
        operador,
        izquierda,
        derecha,
      })),
    ),
  );
}

/** Los números de Catalan: 1, 2, 5, 14, 42… */
export function cuantosArboles(operadores: number): number {
  let cuantos = 1;
  for (let n = 1; n <= operadores; n += 1) cuantos = (cuantos * 2 * (2 * n - 1)) / (n + 1);
  return cuantos;
}

/** Si el primero, a medias, puede acabar siendo el segundo. */
export function puedeAcabarEn(aMedias: Arbol, entero: Arbol): boolean {
  if (aMedias.clase !== 'cuenta') return true;
  return (
    entero.clase === 'cuenta' &&
    entero.operador === aMedias.operador &&
    puedeAcabarEn(aMedias.izquierda, entero.izquierda) &&
    puedeAcabarEn(aMedias.derecha, entero.derecha)
  );
}

export const sonIguales = (uno: Arbol, otro: Arbol): boolean => JSON.stringify(uno) === JSON.stringify(otro);

/** Las cuentas de un árbol, con lo hondo que está cada una: la de encima, en el 0. */
export const cuentasDe = (
  arbol: Arbol,
  hondo = 0,
): readonly { readonly cuenta: Extract<Arbol, { clase: 'cuenta' }>; readonly hondo: number }[] =>
  arbol.clase === 'cuenta'
    ? [
        { cuenta: arbol, hondo },
        ...cuentasDe(arbol.izquierda, hondo + 1),
        ...cuentasDe(arbol.derecha, hondo + 1),
      ]
    : [];

/** El árbol escrito en una línea, con paréntesis donde hay una cuenta dentro de otra. */
export function escribirArbol(frase: Frase, arbol: Arbol): string {
  const dentro = (otro: Arbol): string => {
    const texto = escribirArbol(frase, otro);
    return otro.clase === 'numero' ? texto : `(${texto})`;
  };
  switch (arbol.clase) {
    case 'numero':
      return String(frase.numeros[arbol.lugar]);
    case 'abierto':
      return escribirFrase({
        numeros: frase.numeros.slice(arbol.desde, arbol.hasta + 1),
        operadores: frase.operadores.slice(arbol.desde, arbol.hasta),
      });
    case 'cuenta':
      return `${dentro(arbol.izquierda)} ${frase.operadores[arbol.operador] ?? '?'} ${dentro(arbol.derecha)}`;
  }
}

/* — Lo que valen ————————————————————————————————————————————————————————————————— */

/** Exacta: `7 / 2` no es 3 ni 3,5, son siete medios. */
interface Fraccion {
  readonly arriba: bigint;
  /** Siempre positivo. */
  readonly abajo: bigint;
}
const comun = (a: bigint, b: bigint): bigint => (b === 0n ? a : comun(b, a % b));
function reducida(arriba: bigint, abajo: bigint): Fraccion {
  const [signo, tamano] = [
    abajo < 0n ? -1n : 1n,
    comun(arriba < 0n ? -arriba : arriba, abajo < 0n ? -abajo : abajo),
  ];
  return { arriba: (signo * arriba) / tamano, abajo: (signo * abajo) / tamano };
}

function operar(operador: Operador, a: Fraccion, b: Fraccion): Fraccion | null {
  switch (operador) {
    case '+':
      return reducida(a.arriba * b.abajo + b.arriba * a.abajo, a.abajo * b.abajo);
    case '-':
      return reducida(a.arriba * b.abajo - b.arriba * a.abajo, a.abajo * b.abajo);
    case '*':
      return reducida(a.arriba * b.arriba, a.abajo * b.abajo);
    case '/':
      return b.arriba === 0n ? null : reducida(a.arriba * b.abajo, a.abajo * b.arriba);
  }
}

function calcular(frase: Frase, arbol: Arbol): Fraccion | null {
  if (arbol.clase === 'abierto') return null;
  if (arbol.clase === 'numero') return { arriba: BigInt(frase.numeros[arbol.lugar] ?? 0), abajo: 1n };
  const [a, b] = [calcular(frase, arbol.izquierda), calcular(frase, arbol.derecha)];
  const operador = frase.operadores[arbol.operador];
  return a === null || b === null || operador === undefined ? null : operar(operador, a, b);
}

/** Lo que vale, o `null` si le falta algo o divide entre cero. */
export function vale(frase: Frase, arbol: Arbol): string | null {
  const total = calcular(frase, arbol);
  if (total === null) return null;
  return total.abajo === 1n ? String(total.arriba) : `${String(total.arriba)}/${String(total.abajo)}`;
}

/** El que más vale de unos árboles enteros. Los que dividen entre cero no cuentan. */
export function elQueMasVale(frase: Frase, arboles: readonly Arbol[]): Arbol | null {
  let mejor: { readonly arbol: Arbol; readonly total: Fraccion } | null = null;
  for (const arbol of arboles) {
    const total = calcular(frase, arbol);
    if (total === null) continue;
    if (mejor === null || total.arriba * mejor.total.abajo > mejor.total.arriba * total.abajo)
      mejor = { arbol, total };
  }
  return mejor?.arbol ?? null;
}
