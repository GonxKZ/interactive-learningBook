/**
 * Tres maneras de leer un declarador, programadas al pie de la letra: la de la gramática y las dos recetas
 * que se enseñan por ahí.
 *
 * - **Del nombre hacia fuera.** Dentro de cada paréntesis, primero todos los sufijos (`[]` y `()`) de
 *   izquierda a derecha, y después los prefijos (`*`, `&`, `S::*`) de derecha a izquierda. Es lo que dice
 *   la gramática: un sufijo se pega al nombre antes que un prefijo.
 * - **De derecha a izquierda.** Se anuncia el nombre y se lee la línea desde el final, saltándose los
 *   paréntesis que agrupan.
 * - **En espiral.** Desde el nombre se da una vuelta: una pieza a la derecha, una a la izquierda, otra a la
 *   derecha… Lo que hay dentro de un paréntesis se acaba antes de salir de él.
 */
import type { Declarador } from './arbol.ts';
import type { Capa } from './significado.ts';
import { escribirLimite } from './tipos.ts';

export const RECETAS = ['gramatica', 'derecha-a-izquierda', 'espiral'] as const;
export type Receta = (typeof RECETAS)[number];

const esSufijo = ({ clase }: Capa): boolean => clase === 'array' || clase === 'funcion';

/** Las capas repartidas por paréntesis, de dentro afuera, y en cada uno del nombre hacia fuera. */
function porNiveles(declarador: Declarador, capas: readonly Capa[]): Capa[][] {
  const niveles: Capa[][] = [[]];
  let actual = declarador;
  while (actual.forma !== 'nombre' && actual.forma !== 'hueco') {
    const { id } = actual;
    if (actual.forma === 'parentesis') niveles.unshift([]);
    else niveles[0]?.unshift(...capas.filter(({ nodo }) => nodo === id));
    actual = actual.dentro;
  }
  return niveles;
}

function enEspiral(nivel: readonly Capa[]): Capa[] {
  const derecha = nivel.filter(esSufijo);
  const izquierda = nivel.filter((capa) => !esSufijo(capa));
  const vueltas = Math.max(derecha.length, izquierda.length);
  return Array.from({ length: vueltas }, (_, vuelta) => [derecha[vuelta], izquierda[vuelta]])
    .flat()
    .filter((capa) => capa !== undefined);
}

/** Las capas en el orden en que las lee cada receta. `capas` viene del nombre hacia fuera. */
export function ordenDe(receta: Receta, declarador: Declarador, capas: readonly Capa[]): readonly Capa[] {
  switch (receta) {
    case 'gramatica':
      return capas;
    case 'derecha-a-izquierda':
      // A la derecha del nombre, la última capa es la más lejana; a la izquierda, la primera es la más cercana.
      return [...capas.filter(esSufijo).reverse(), ...capas.filter((capa) => !esSufijo(capa))];
    case 'espiral':
      return porNiveles(declarador, capas).flatMap(enEspiral);
  }
}

/**
 * La primera capa en la que una lectura se aparta de la buena, o `null` si dicen lo mismo. Cambiar de sitio
 * dos capas iguales no cambia lo que se dice, así que se comparan por lo que dicen.
 */
export function dondeSeAparta(orden: readonly Capa[], buena: readonly Capa[]): number | null {
  const lugar = buena.findIndex((capa, posicion) => {
    const otra = orden[posicion];
    return otra === undefined || loQueDice(otra) !== loQueDice(capa);
  });
  return lugar === -1 ? null : lugar;
}

function loQueDice(capa: Capa): string {
  switch (capa.clase) {
    case 'puntero':
      return `* ${capa.cv.join(' ')}`;
    case 'referencia':
      return capa.valor;
    case 'miembro':
      return `${capa.de}::* ${capa.cv.join(' ')}`;
    case 'array':
      return `[${escribirLimite(capa.limite)}]`;
    case 'funcion':
      // Dos listas de parámetros se dan por distintas: lo que importa es si están en el mismo sitio.
      return `() ${capa.nodo}`;
  }
}
