/** Cómo se colocan los valores de un tipo para que se vea por qué se multiplica o se suma. */
import { cuantos, escribir, valores } from './tipos.ts';
import type { Tipo } from './tipos.ts';

export interface Fila {
  readonly rotulo: string;
  readonly valores: readonly string[];
}

export interface Figura {
  /** Lo que hay encima de cada columna, si las filas son todas iguales. */
  readonly columnas: readonly string[] | null;
  readonly filas: readonly Fila[];
}

/** Las casillas que caben con su nombre. */
export const CABEN = { filas: 8, columnas: 6 } as const;
/** Los puntos que caben si no se puede tocar cada uno. */
export const PUNTOS = 256n;

const enTantos = (lista: readonly string[], de: number): readonly (readonly string[])[] =>
  Array.from({ length: Math.ceil(lista.length / de) }, (_, i) => lista.slice(i * de, (i + 1) * de));

/** ¿Cabe cada valor en una casilla que se pueda tocar? */
export const seTocan = (figura: Figura): boolean =>
  figura.filas.length <= CABEN.filas && figura.filas.every((fila) => fila.valores.length <= CABEN.columnas);

const palabraMasLarga = (rotulos: readonly string[]): number =>
  Math.max(0, ...rotulos.flatMap((rotulo) => rotulo.split(' ')).map((palabra) => palabra.length));

/**
 * La última parte va en columnas, y las demás, juntas, en filas. Encima de una columna hay poco sitio, y si así sobra
 * alguna palabra se cambian.
 */
function rejilla(partes: readonly Tipo[], todos: readonly string[]): Figura {
  const ultima = partes.at(-1);
  const suyos = ultima === undefined ? [] : valores(ultima);
  const cada = Math.max(1, suyos.length);
  const primeros = valores({ clase: 'producto', nombre: 'tuple', partes: partes.slice(0, -1) }).map((uno) =>
    uno.slice(1, -1),
  );
  const derecha: Figura = {
    columnas: suyos,
    filas: enTantos(todos, cada).map((fila, i) => ({ rotulo: primeros[i] ?? '', valores: fila })),
  };
  const girada: Figura = {
    columnas: primeros,
    filas: suyos.map((rotulo, i) => ({ rotulo, valores: todos.filter((_, k) => k % cada === i) })),
  };
  const mejor = partes.length > 1 && palabraMasLarga(primeros) < palabraMasLarga(suyos);
  return mejor && seTocan(girada) ? girada : derecha;
}

/** `null` si hay tantos que no se pueden enseñar uno a uno. */
export function figuraDe(tipo: Tipo): Figura | null {
  if (cuantos(tipo) > PUNTOS) return null;
  const todos = valores(tipo);
  if (todos.length === 0) return null;
  switch (tipo.clase) {
    case 'suelto':
      return { columnas: null, filas: [{ rotulo: tipo.nombre, valores: todos }] };
    case 'opcional':
      return {
        columnas: null,
        filas: [
          { rotulo: 'vacío', valores: todos.slice(0, 1) },
          { rotulo: escribir(tipo.de), valores: todos.slice(1) },
        ],
      };
    case 'suma': {
      let desde = 0;
      const filas: Fila[] = [];
      for (const parte of tipo.partes) {
        const hasta = desde + Number(cuantos(parte));
        filas.push({ rotulo: escribir(parte), valores: todos.slice(desde, hasta) });
        desde = hasta;
      }
      return { columnas: null, filas };
    }
    case 'producto':
      return rejilla(tipo.partes, todos);
    case 'funcion':
      // Una función es una tupla con un hueco por cada entrada.
      return rejilla(
        valores(tipo.de).map(() => tipo.a),
        todos,
      );
  }
}
