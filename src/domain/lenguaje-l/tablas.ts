/** Consultas a tablas que el análisis ya ha rellenado. Si falta algo, el fallo es del compilador. */

export function buscar<Clave, Dato>(tabla: ReadonlyMap<Clave, Dato>, clave: Clave): Dato {
  const dato = tabla.get(clave);
  if (dato === undefined)
    throw new ReferenceError(`El compilador de L no ha apuntado nada de ${String(clave)}.`);
  return dato;
}

export function en<Dato>(lista: readonly Dato[], lugar: number): Dato {
  const dato = lista[lugar];
  if (dato === undefined) throw new RangeError(`El compilador de L ha pedido el lugar ${lugar} y no existe.`);
  return dato;
}
