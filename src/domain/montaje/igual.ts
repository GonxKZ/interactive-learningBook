/** Si dos trozos de un montaje dicen lo mismo, aunque sean objetos distintos. */

/**
 * Un montaje se vuelve a escribir entero en cada estado, y casi todo sale igual que estaba. Las listas de bytes no se
 * miran por dentro: son largas, y para decir que han cambiado está `edicion`, que se compara como lo demás. En un montaje
 * no hay `Map`, ni `Set`, ni fechas, y aquí no se distinguen.
 */
export function dicenLoMismo(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b))
    return ArrayBuffer.isView(a) && ArrayBuffer.isView(b) && a.byteLength === b.byteLength;
  // Una lista vacía y un objeto vacío tienen las mismas claves: ninguna.
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [deA, deB] = [Object.keys(a), Object.keys(b)];
  return (
    deA.length === deB.length &&
    deA.every(
      (clave) => Object.hasOwn(b, clave) && dicenLoMismo(Reflect.get(a, clave), Reflect.get(b, clave)),
    )
  );
}
