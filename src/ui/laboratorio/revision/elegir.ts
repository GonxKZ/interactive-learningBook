/**
 * Unos pocos que representen a todos, en su orden: la mitad, los que más pesan en cada cosa que se mira, por turnos;
 * los demás, repartidos de principio a fin.
 */
export function elegirRepresentativos<Uno>(
  todos: readonly Uno[],
  cuantos: number,
  ...pesos: readonly ((uno: Uno) => number)[]
): readonly Uno[] {
  if (todos.length <= cuantos) return todos;
  const deMasAMenos = pesos.map((peso) =>
    todos
      .map((uno, lugar) => ({ lugar, peso: peso(uno) }))
      .sort((uno, otro) => otro.peso - uno.peso)
      .map(({ lugar }) => lugar),
  );
  const porTurnos = todos.flatMap((_, puesto) => deMasAMenos.flatMap((lugares) => lugares[puesto] ?? []));
  const elegidos = new Set([...new Set(porTurnos)].slice(0, Math.floor(cuantos / 2)));
  const quedan = todos.map((_, lugar) => lugar).filter((lugar) => !elegidos.has(lugar));
  const faltan = cuantos - elegidos.size;
  for (let turno = 0; turno < faltan; turno += 1) {
    const lugar = quedan[faltan === 1 ? 0 : Math.round((turno * (quedan.length - 1)) / (faltan - 1))];
    if (lugar !== undefined) elegidos.add(lugar);
  }
  return todos.filter((_, lugar) => elegidos.has(lugar));
}
