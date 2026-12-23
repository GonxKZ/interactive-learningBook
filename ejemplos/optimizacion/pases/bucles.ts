// Sacar de los bucles lo que da lo mismo en todas las vueltas.
import { puedeFallar, sinPhi, sustituye } from './comun.ts';
import { de, dominadores, ordenar } from './grafo.ts';
import { predecesores, sucesores } from './grafo.ts';
import type { Bloque, Funcion } from './ir.ts';

type Bucle = { cabecera: string; dentro: Set<string> };

// region: encuentra
/** Hay un bucle donde un salto vuelve a un bloque que lo domina. */
export function buclesDe({ bloques }: Funcion): Bucle[] {
  const orden = ordenar(bloques);
  const llegan = predecesores(bloques);
  const inmediato = dominadores(orden, llegan);
  const domina = (uno: string, otro: string): boolean =>
    uno === otro ||
    (otro !== orden[0] && domina(uno, de(inmediato, otro)));
  const bucles = new Map<string, Set<string>>();
  for (const { nombre, final } of bloques)
    for (const cabecera of sucesores(final)) {
      if (!domina(cabecera, nombre)) continue;
      const dentro = bucles.get(cabecera) ?? new Set([cabecera]);
      const pendientes = [nombre];
      for (const bloque of pendientes) {
        if (dentro.has(bloque)) continue;
        dentro.add(bloque);
        pendientes.push(...de(llegan, bloque));
      }
      bucles.set(cabecera, dentro);
    }
  return [...bucles].map(([cabecera, dentro]) => ({ cabecera, dentro }));
}
// endregion

/** El bloque por el que se entra al bucle, si solo hay uno. */
function entrada(funcion: Funcion, bucle: Bucle): Bloque | undefined {
  const fuera = funcion.bloques.filter(
    ({ nombre, final }) =>
      !bucle.dentro.has(nombre) &&
      sucesores(final).includes(bucle.cabecera),
  );
  return fuera.length === 1 && fuera[0]?.final.clase === 'salta'
    ? fuera[0]
    : undefined;
}

export function bucles(funcion: Funcion, sinMirar = false): Funcion {
  const nueva = sustituye(funcion, (o) => o);
  const deDentroAfuera = buclesDe(nueva).sort(
    (a, b) => a.dentro.size - b.dentro.size,
  );
  for (const bucle of deDentroAfuera) {
    const antes = entrada(nueva, bucle);
    if (antes === undefined) continue;
    const suyos = nueva.bloques.filter((b) => bucle.dentro.has(b.nombre));
    // region: saca
    const cambian = new Set(
      suyos.flatMap((b) => b.instrucciones.map((i) => i.destino)),
    );
    let saca = true;
    while (saca) {
      saca = false;
      for (const bloque of suyos)
        for (const i of bloque.instrucciones.filter(sinPhi)) {
          if (i.destino === null || !cambian.has(i.destino)) continue;
          if (i.operandos.some((o) => cambian.has(o))) continue;
          if (puedeFallar(i) && !sinMirar) continue;
          antes.instrucciones.push(i);
          cambian.delete(i.destino);
          saca = true;
        }
    }
    // endregion
    for (const bloque of suyos)
      bloque.instrucciones = bloque.instrucciones.filter(
        (i) => !antes.instrucciones.includes(i),
      );
  }
  return nueva;
}
