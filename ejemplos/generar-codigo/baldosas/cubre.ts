// Dos maneras de cubrir un árbol con baldosas.
import type { Arbol } from './arbol.ts';
import { encaja, type Baldosa, type Pendientes } from './baldosas.ts';

/** Una baldosa puesta, con las que se han puesto debajo. */
export type Puesta = {
  baldosa: Baldosa;
  pendientes: Pendientes;
  debajo: Map<string, Puesta | null>;
  coste: number;
};

const esVariable = ({ nombre, hijos }: Arbol): boolean =>
  hijos.length === 0 && !/^-?\d+$/.test(nombre);

type Cubrir = (arbol: Arbol) => Puesta | null;

/** Pone una baldosa y cubre con `cubrir` lo que queda debajo. */
function pone(
  baldosa: Baldosa,
  arbol: Arbol,
  cubrir: Cubrir,
): Puesta | null {
  const pendientes = encaja(baldosa.patron, arbol);
  if (pendientes === null) return null;
  let { coste } = baldosa;
  const debajo = new Map<string, Puesta | null>();
  for (const [cual, resto] of pendientes) {
    if (!cual.startsWith('R')) continue;
    const suya = cubrir(resto);
    debajo.set(cual, suya);
    coste += suya?.coste ?? 0;
  }
  return { baldosa, pendientes, debajo, coste };
}

// region: voraz
/** Pone la primera que encaja, que es la más grande. */
export function voraz(baldosas: Baldosa[], arbol: Arbol): Puesta | null {
  if (esVariable(arbol)) return null; // ya está en un registro
  for (const baldosa of baldosas) {
    const puesta = pone(baldosa, arbol, (resto) =>
      voraz(baldosas, resto),
    );
    if (puesta !== null) return puesta;
  }
  throw new Error(`nada cubre ${arbol.nombre}`);
}
// endregion

// region: optima
/** Prueba todas las que encajan y se queda con la más barata. */
export function optima(baldosas: Baldosa[], arbol: Arbol): Puesta | null {
  const hechos = new Map<Arbol, Puesta | null>();
  const cubrir: Cubrir = (resto) => {
    if (esVariable(resto)) return null;
    const hecho = hechos.get(resto);
    if (hecho !== undefined) return hecho;
    let mejor: Puesta | null = null;
    for (const baldosa of baldosas) {
      const puesta = pone(baldosa, resto, cubrir);
      if (puesta === null) continue;
      if (mejor === null || puesta.coste < mejor.coste) mejor = puesta;
    }
    hechos.set(resto, mejor);
    return mejor;
  };
  return cubrir(arbol);
}
// endregion
