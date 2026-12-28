/** El recorrido en profundidad del capítulo: una pila de páginas abiertas y un reloj que avanza al abrir y al cerrar. */
import { PAGINAS } from './wiki.ts';
import type { Enlaces, Pagina } from './wiki.ts';

/** De qué clase es un enlace, que se sabe al mirarlo por cómo está la página a la que lleva. */
export type Clase = 'arbol' | 'atras' | 'delante' | 'lado';

export interface Mirado {
  readonly de: Pagina;
  readonly a: Pagina;
  readonly clase: Clase;
}

type Horas = Readonly<Record<Pagina, number | null>>;

export interface Recorrido {
  readonly enlaces: Enlaces;
  readonly empieza: Pagina;
  /** La última que se ha apuntado. */
  readonly hora: number;
  readonly entrada: Horas;
  readonly salida: Horas;
  /** Las páginas abiertas, en el orden en que se abrieron. */
  readonly pila: readonly Pagina[];
  readonly mirados: readonly Mirado[];
}

const SIN_HORAS: Horas = {
  ...{ inicio: null, cafe: null, grano: null, molino: null },
  ...{ agua: null, taza: null, te: null, hoja: null },
};

export const sinEmpezar = (enlaces: Enlaces, empieza: Pagina): Recorrido => ({
  ...{ enlaces, empieza, hora: 0, pila: [], mirados: [] },
  ...{ entrada: SIN_HORAS, salida: SIN_HORAS },
});

/** Los enlaces de una página que no se han mirado, en su orden. */
export const porMirar = ({ enlaces, mirados }: Recorrido, pagina: Pagina): readonly Pagina[] =>
  enlaces[pagina].filter((a) => !mirados.some((mirado) => mirado.de === pagina && mirado.a === a));

/** Por dónde se empieza cuando no hay ninguna abierta: por la que se diga y, después, por la primera que falte. */
export const siguienteRaiz = ({ empieza, entrada }: Recorrido): Pagina | null =>
  [empieza, ...PAGINAS].find((pagina) => entrada[pagina] === null) ?? null;

/**
 * Si no se había abierto, se llega por el enlace, y es del árbol. Si sigue abierta, se vuelve atrás. Si ya se cerró, es
 * hacia delante cuando se abrió después que la página de la que sale, y de lado cuando se abrió antes.
 */
export function claseDe({ entrada, salida }: Recorrido, de: Pagina, a: Pagina): Clase {
  const [suya, laOtra] = [entrada[de], entrada[a]];
  if (laOtra === null) return 'arbol';
  if (salida[a] === null) return 'atras';
  return suya !== null && laOtra > suya ? 'delante' : 'lado';
}

export function abrir(recorrido: Recorrido, pagina: Pagina): Recorrido {
  const hora = recorrido.hora + 1;
  return {
    ...recorrido,
    hora,
    entrada: { ...recorrido.entrada, [pagina]: hora },
    pila: [...recorrido.pila, pagina],
  };
}

export function mirar(recorrido: Recorrido, de: Pagina, a: Pagina): Recorrido {
  const clase = claseDe(recorrido, de, a);
  const mirado: Recorrido = { ...recorrido, mirados: [...recorrido.mirados, { de, a, clase }] };
  return clase === 'arbol' ? abrir(mirado, a) : mirado;
}

export function cerrar(recorrido: Recorrido, pagina: Pagina): Recorrido {
  const hora = recorrido.hora + 1;
  return {
    ...recorrido,
    hora,
    salida: { ...recorrido.salida, [pagina]: hora },
    pila: recorrido.pila.slice(0, -1),
  };
}

/** Las páginas en el orden en que se abrieron. Las que faltan, detrás. */
export const enOrden = ({ entrada }: Recorrido): readonly Pagina[] =>
  PAGINAS.toSorted((una, otra) => (entrada[una] ?? Infinity) - (entrada[otra] ?? Infinity) || 0);
