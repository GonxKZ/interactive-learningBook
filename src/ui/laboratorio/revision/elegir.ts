/**
 * Unos pocos que representen a todos, en su orden: la mitad, los que más texto llevan, que son los que se salen
 * de su sitio; los demás, repartidos de principio a fin.
 */
export function elegirRepresentativos<Uno>(
  todos: readonly Uno[],
  cuantos: number,
  largo: (uno: Uno) => number,
): readonly Uno[] {
  if (todos.length <= cuantos) return todos;
  const conMasTexto = todos
    .map((uno, lugar) => ({ lugar, largo: largo(uno) }))
    .sort((uno, otro) => otro.largo - uno.largo)
    .slice(0, Math.floor(cuantos / 2))
    .map(({ lugar }) => lugar);
  const elegidos = new Set(conMasTexto);
  const quedan = todos.map((_, lugar) => lugar).filter((lugar) => !elegidos.has(lugar));
  const faltan = cuantos - elegidos.size;
  for (let turno = 0; turno < faltan; turno += 1) {
    const lugar = quedan[faltan === 1 ? 0 : Math.round((turno * (quedan.length - 1)) / (faltan - 1))];
    if (lugar !== undefined) elegidos.add(lugar);
  }
  return todos.filter((_, lugar) => elegidos.has(lugar));
}
