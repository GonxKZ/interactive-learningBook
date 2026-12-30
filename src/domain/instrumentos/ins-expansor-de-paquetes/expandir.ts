/** Repartir el paquete, un elemento cada vez. A medias, lo que queda sigue siendo una expansión con menos elementos. */
import { escribir, PAQUETE } from './arbol.ts';
import type { Argumento, Nodo } from './arbol.ts';

export interface Paso {
  /** Cómo queda todo, o `null` si no compila. */
  readonly arbol: Nodo | null;
  /** Lo que se copia, tal como se escribe. */
  readonly patron: string;
  /** El elemento con el que se ha hecho la copia, o `null` si el paquete está vacío. */
  readonly con: string | null;
  readonly copia: string;
  readonly enPlegado: boolean;
  /** Cuántos quedan por repartir de esta expansión. */
  readonly quedan: number;
}

/** El patrón con un elemento en el sitio del paquete. Lo que ya tiene sus puntos se ha expandido antes. */
function conEl(nodo: Nodo, elemento: string): Nodo {
  switch (nodo.clase) {
    case 'nombre':
      return nodo.nombre === PAQUETE ? { clase: 'nombre', nombre: elemento } : nodo;
    case 'llamada':
      return {
        ...nodo,
        argumentos: nodo.argumentos.map((uno) => ({ ...uno, patron: conEl(uno.patron, elemento) })),
      };
    case 'operacion':
      return { ...nodo, izquierda: conEl(nodo.izquierda, elemento), derecha: conEl(nodo.derecha, elemento) };
    case 'parentesis':
      return { ...nodo, dentro: conEl(nodo.dentro, elemento) };
    case 'plegado':
      return nodo;
  }
}

const recien = (nodo: Nodo): Nodo => ({ ...nodo, nuevo: true });
/** Lo que era nuevo en el paso anterior ya no lo es. */
function sinNuevos(nodo: Nodo): Nodo {
  const { nuevo: _, ...resto } = nodo;
  switch (resto.clase) {
    case 'nombre':
      return resto;
    case 'llamada':
      return {
        ...resto,
        argumentos: resto.argumentos.map((uno) => ({ ...uno, patron: sinNuevos(uno.patron) })),
      };
    case 'operacion':
      return { ...resto, izquierda: sinNuevos(resto.izquierda), derecha: sinNuevos(resto.derecha) };
    case 'parentesis':
      return { ...resto, dentro: sinNuevos(resto.dentro) };
    case 'plegado':
      return {
        ...resto,
        patron: sinNuevos(resto.patron),
        inicial: resto.inicial === null ? null : sinNuevos(resto.inicial),
      };
  }
}

type Plegado = Extract<Nodo, { clase: 'plegado' }>;

function plegar(nodo: Plegado, elementos: readonly string[]): Paso {
  const { operador, desde, patron, inicial } = nodo;
  const quedaban = nodo.quedan ?? elementos;
  const con = (desde === 'principio' ? quedaban[0] : quedaban.at(-1)) ?? null;
  const escrito = escribir(patron);
  if (con === null) {
    return { arbol: inicial, patron: escrito, con, copia: '', enPlegado: true, quedan: 0 };
  }
  const copia = conEl(patron, con);
  const quedan = desde === 'principio' ? quedaban.slice(1) : quedaban.slice(0, -1);
  const [izquierda, derecha] = desde === 'principio' ? [inicial, copia] : [copia, inicial];
  const junto: Nodo =
    izquierda === null || derecha === null
      ? recien(copia)
      : { clase: 'parentesis', nuevo: true, dentro: { clase: 'operacion', operador, izquierda, derecha } };
  return {
    arbol: quedan.length === 0 ? junto : { ...nodo, inicial: junto, quedan },
    patron: escrito,
    con,
    copia: escribir(copia),
    enPlegado: true,
    quedan: quedan.length,
  };
}

function repartir(
  argumento: Argumento,
  elementos: readonly string[],
): {
  readonly paso: Omit<Paso, 'arbol'>;
  readonly argumentos: readonly Argumento[];
} {
  const { patron } = argumento;
  const [con, ...quedan] = argumento.quedan ?? elementos;
  const escrito = escribir(patron);
  if (con === undefined) {
    return {
      paso: { patron: escrito, con: null, copia: '', enPlegado: false, quedan: 0 },
      argumentos: [],
    };
  }
  const copia = conEl(patron, con);
  return {
    paso: { patron: escrito, con, copia: escribir(copia), enPlegado: false, quedan: quedan.length },
    argumentos: [
      { patron: recien(copia), puntos: false },
      ...(quedan.length === 0 ? [] : [{ patron, puntos: true, quedan }]),
    ],
  };
}

/**
 * El primer paso que se pueda dar dentro de `nodo`, empezando por lo más hondo, salvo con el paquete vacío. `null` si no
 * queda nada que repartir.
 */
function dentroDe(nodo: Nodo, elementos: readonly string[]): Paso | null {
  /** Da el paso en un hijo y pone en su sitio lo que quede. */
  const en = (hijo: Nodo, poner: (nuevo: Nodo) => Nodo): Paso | null => {
    const paso = dentroDe(hijo, elementos);
    return paso === null ? null : { ...paso, arbol: paso.arbol === null ? null : poner(paso.arbol) };
  };
  switch (nodo.clase) {
    case 'nombre':
      return null;
    case 'parentesis':
      return en(nodo.dentro, (dentro) => ({ ...nodo, dentro }));
    case 'operacion':
      return (
        en(nodo.izquierda, (izquierda) => ({ ...nodo, izquierda })) ??
        en(nodo.derecha, (derecha) => ({ ...nodo, derecha }))
      );
    case 'plegado':
      return (
        (nodo.quedan === undefined && elementos.length > 0
          ? en(nodo.patron, (patron) => ({ ...nodo, patron }))
          : null) ?? plegar(nodo, elementos)
      );
    case 'llamada': {
      for (const [i, argumento] of nodo.argumentos.entries()) {
        const poner = (suyos: readonly Argumento[]): Nodo => ({
          ...nodo,
          argumentos: nodo.argumentos.toSpliced(i, 1, ...suyos),
        });
        // Con el paquete vacío no se hace ninguna copia, y lo que hubiera dentro del patrón no llega a existir.
        const seCopia = !argumento.puntos || elementos.length > 0;
        const paso = seCopia ? en(argumento.patron, (patron) => poner([{ ...argumento, patron }])) : null;
        if (paso !== null) return paso;
        if (!argumento.puntos) continue;
        const { paso: dado, argumentos } = repartir(argumento, elementos);
        return { ...dado, arbol: poner(argumentos) };
      }
      return null;
    }
  }
}

export const darPaso = (arbol: Nodo, elementos: readonly string[]): Paso | null =>
  dentroDe(sinNuevos(arbol), elementos);
