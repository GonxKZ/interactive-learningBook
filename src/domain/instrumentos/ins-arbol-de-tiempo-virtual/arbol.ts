/**
 * Un árbol rojinegro que solo sabe insertar, sin cambiar nunca lo que ya había (Okasaki, 1999). Las reglas son las de
 * siempre: la raíz es negra, un nodo rojo no tiene hijos rojos y todos los caminos pasan por el mismo número de
 * negros. De ahí sale que ningún camino mida más del doble que otro.
 */
export interface Nodo<Valor> {
  readonly rojo: boolean;
  readonly clave: number;
  readonly valor: Valor;
  readonly izquierdo: Arbol<Valor>;
  readonly derecho: Arbol<Valor>;
}
export type Arbol<Valor> = Nodo<Valor> | null;

const nodo = <Valor>(
  rojo: boolean,
  izquierdo: Arbol<Valor>,
  { clave, valor }: Pick<Nodo<Valor>, 'clave' | 'valor'>,
  derecho: Arbol<Valor>,
): Nodo<Valor> => ({ rojo, clave, valor, izquierdo, derecho });

/** Dos rojos seguidos debajo de un negro se convierten en un rojo con dos hijos negros. */
function equilibrar<Valor>(arbol: Nodo<Valor>): Nodo<Valor> {
  const { rojo, izquierdo: i, derecho: d } = arbol;
  if (rojo) return arbol;
  const repartir = (
    a: Arbol<Valor>,
    x: Nodo<Valor>,
    b: Arbol<Valor>,
    y: Nodo<Valor>,
    c: Arbol<Valor>,
    z: Nodo<Valor>,
    e: Arbol<Valor>,
  ): Nodo<Valor> => nodo(true, nodo(false, a, x, b), y, nodo(false, c, z, e));
  if (i?.rojo === true) {
    if (i.izquierdo?.rojo === true)
      return repartir(i.izquierdo.izquierdo, i.izquierdo, i.izquierdo.derecho, i, i.derecho, arbol, d);
    if (i.derecho?.rojo === true)
      return repartir(i.izquierdo, i, i.derecho.izquierdo, i.derecho, i.derecho.derecho, arbol, d);
  }
  if (d?.rojo === true) {
    if (d.izquierdo?.rojo === true)
      return repartir(i, arbol, d.izquierdo.izquierdo, d.izquierdo, d.izquierdo.derecho, d, d.derecho);
    if (d.derecho?.rojo === true)
      return repartir(i, arbol, d.izquierdo, d, d.derecho.izquierdo, d.derecho, d.derecho.derecho);
  }
  return arbol;
}

/** Con la misma clave, el que llega después queda a la derecha. */
export function insertar<Valor>(arbol: Arbol<Valor>, clave: number, valor: Valor): Nodo<Valor> {
  const bajar = (aqui: Arbol<Valor>): Nodo<Valor> => {
    if (aqui === null) return nodo(true, null, { clave, valor }, null);
    return equilibrar(
      clave < aqui.clave
        ? { ...aqui, izquierdo: bajar(aqui.izquierdo) }
        : { ...aqui, derecho: bajar(aqui.derecho) },
    );
  };
  return { ...bajar(arbol), rojo: false };
}

export const enOrden = <Valor>(arbol: Arbol<Valor>): readonly Nodo<Valor>[] =>
  arbol === null ? [] : [...enOrden(arbol.izquierdo), arbol, ...enOrden(arbol.derecho)];

/** Cuántos negros hay en cualquier camino hacia abajo, o `null` si se rompe alguna de las reglas. */
export function alturaNegra<Valor>(arbol: Arbol<Valor>): number | null {
  if (arbol === null) return 0;
  const { rojo, izquierdo, derecho } = arbol;
  if (rojo && (izquierdo?.rojo === true || derecho?.rojo === true)) return null;
  const altura = alturaNegra(izquierdo);
  return altura === null || altura !== alturaNegra(derecho) ? null : altura + (rojo ? 0 : 1);
}

/** La raíz es negra, se cumplen las demás reglas y las claves van de menor a mayor. */
export const cumpleSusReglas = <Valor>(arbol: Arbol<Valor>): boolean =>
  arbol?.rojo !== true &&
  alturaNegra(arbol) !== null &&
  enOrden(arbol).every(({ clave }, lugar, todos) => clave >= (todos[lugar - 1]?.clave ?? clave));
