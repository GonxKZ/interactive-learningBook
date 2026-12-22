/** La tabla con listas: un array de punteros y, de cada uno, una lista de nodos pedidos con `malloc`. */
import type { ClaveMudada, GrabadoraDeTabla, Manera } from './hechos.ts';
import { crecer } from './mudanza.ts';
import type { Traslado } from './mudanza.ts';
import {
  CASILLA,
  CLAVE_DE_NODO,
  NINGUNO,
  NODO,
  devolver,
  direccionDeCasilla,
  maximoDe,
  reservar,
  sitioDe,
} from './modelo.ts';
import type { Forma } from './modelo.ts';

interface Hallazgo {
  readonly cubo: number;
  readonly nodo: number;
  /** El nodo que lo señala, o `null` si lo señala el cubo. */
  readonly anterior: number | null;
}

/** Sigue la lista del cubo hasta dar con la clave. Cada nodo está donde dice el anterior. */
function recorrer(g: GrabadoraDeTabla, forma: Forma, clave: number): Hallazgo | null {
  const { tabla } = g.cabecera();
  const cubo = sitioDe(forma, tabla, clave);
  let nodo = g.leer(direccionDeCasilla(tabla, cubo), CASILLA);
  g.paso({ tipo: 'mira-cubo', clave, cubo, nodo });
  let anterior: number | null = null;
  while (nodo !== NINGUNO) {
    const suya = g.leer(nodo + CLAVE_DE_NODO, CASILLA, true);
    g.comparar();
    if (suya === clave) {
      g.paso({ tipo: 'mira-nodo', clave, nodo, suya, siguiente: null });
      return { cubo, nodo, anterior };
    }
    const siguiente = g.leer(nodo, CASILLA);
    g.paso({ tipo: 'mira-nodo', clave, nodo, suya, siguiente });
    anterior = nodo;
    nodo = siguiente;
  }
  return null;
}

const traslado = (forma: Forma): Traslado => ({
  tanda: 8,
  limpiar: (g, tabla) => {
    for (let cubo = 0; cubo < tabla.capacidad; cubo += 1)
      g.escribir(direccionDeCasilla(tabla, cubo), CASILLA, NINGUNO);
  },
  // Los nodos no se mueven: se descuelgan de un cubo y se cuelgan de otro.
  mudar: (g, vieja, nueva, desde, hasta) => {
    const claves: ClaveMudada[] = [];
    for (let cubo = desde; cubo < hasta; cubo += 1) {
      let nodo = g.leer(direccionDeCasilla(vieja, cubo), CASILLA);
      while (nodo !== NINGUNO) {
        const clave = g.leer(nodo + CLAVE_DE_NODO, CASILLA, true);
        const siguiente = g.leer(nodo, CASILLA);
        const destino = direccionDeCasilla(nueva, sitioDe(forma, nueva, clave));
        g.escribir(nodo, CASILLA, g.leer(destino, CASILLA));
        g.escribir(destino, CASILLA, nodo);
        claves.push({ clave, nodo });
        nodo = siguiente;
      }
    }
    return claves;
  },
});

export const listas: Manera = {
  buscar: (g, forma, clave) => recorrer(g, forma, clave)?.nodo ?? null,
  poner: (g, forma, clave) => {
    if (recorrer(g, forma, clave) !== null) return false;
    if (g.cabecera().n >= maximoDe(forma, g.cabecera().tabla.capacidad)) crecer(g, forma, traslado(forma));
    const { tabla, n, libres } = g.cabecera();
    const cubo = sitioDe(forma, tabla, clave);
    const nodo = reservar(g, forma, NODO);
    const siguiente = g.leer(direccionDeCasilla(tabla, cubo), CASILLA);
    g.escribir(nodo, CASILLA, siguiente);
    g.escribir(nodo + CLAVE_DE_NODO, CASILLA, clave);
    g.escribir(direccionDeCasilla(tabla, cubo), CASILLA, nodo);
    g.ponerCabecera({ n: n + 1, libres: libres - 1 });
    g.paso({ tipo: 'cuelga-nodo', clave, cubo, nodo, siguiente });
    return true;
  },
  quitar: (g, forma, clave) => {
    const hallado = recorrer(g, forma, clave);
    if (hallado === null) return false;
    const { cubo, nodo, anterior } = hallado;
    const { tabla, n, libres } = g.cabecera();
    const siguiente = g.leer(nodo, CASILLA);
    g.escribir(anterior ?? direccionDeCasilla(tabla, cubo), CASILLA, siguiente);
    devolver(g, forma, nodo);
    g.ponerCabecera({ n: n - 1, libres: libres + 1 });
    g.paso({ tipo: 'descuelga-nodo', clave, cubo, nodo, anterior, siguiente });
    return true;
  },
};
