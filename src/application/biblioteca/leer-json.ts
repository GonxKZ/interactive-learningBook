/** Piezas para comprobar un JSON que llega por la red antes de fiarse de su forma. */

export type Objeto = Readonly<Record<string, unknown>>;

export const esObjeto = (valor: unknown): valor is Objeto =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

export const esEntero = (valor: unknown): valor is number => Number.isInteger(valor);
export const esTexto = (valor: unknown): valor is string => typeof valor === 'string';

/** La lista, si lo es y todo lo que lleva es de la clase que dice `es`. */
export function listaDe<T>(valor: unknown, es: (uno: unknown) => uno is T): readonly T[] | null {
  if (!Array.isArray(valor)) return null;
  const lista: T[] = [];
  for (const uno of valor) {
    if (!es(uno)) return null;
    lista.push(uno);
  }
  return lista;
}

/** Comprueba que un número es el lugar de algo en una lista de `cuantas` cosas. */
export const esLugarEntre =
  (cuantas: number) =>
  (uno: unknown): uno is number =>
    esEntero(uno) && uno >= 0 && uno < cuantas;
