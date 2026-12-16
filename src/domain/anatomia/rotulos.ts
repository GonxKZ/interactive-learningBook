/**
 * Rótulos que nunca se pisan ni se salen.
 *
 * Al construir una lámina se mide cada rótulo con la tipografía real y se comprueba que cabe donde va.
 * Si un nombre no cabe dentro de su pieza, sale fuera como llamada: un rótulo unido a la pieza por una
 * línea fina, en un sitio libre donde la línea no cruce ningún otro rótulo.
 */
import { ampliar, bajoDe, centro, contiene, derechaDe, segmentoCruzaCaja, seSolapan } from './geometria.ts';
import type { Caja, Punto } from './geometria.ts';

export interface RotuloColocado {
  readonly id: string;
  readonly caja: Caja;
}

export type ProblemaDeRotulo =
  | { readonly tipo: 'se-pisan'; readonly a: string; readonly b: string }
  | { readonly tipo: 'se-sale'; readonly id: string };

/** Rótulos fuera del lienzo y pares que se pisan, o que quedan a menos de `aire` uno de otro. */
export function problemasDeRotulos(
  rotulos: readonly RotuloColocado[],
  lienzo: Caja,
  aire = 0,
): readonly ProblemaDeRotulo[] {
  const fuera = rotulos
    .filter(({ caja }) => !contiene(lienzo, caja))
    .map(({ id }): ProblemaDeRotulo => ({ tipo: 'se-sale', id }));
  const holgadas = rotulos.map(({ caja }) => ampliar(caja, aire / 2));
  const pisadas: ProblemaDeRotulo[] = [];
  holgadas.forEach((caja, i) => {
    for (let j = i + 1; j < holgadas.length; j += 1) {
      const otra = holgadas[j];
      if (otra !== undefined && seSolapan(caja, otra)) {
        pisadas.push({ tipo: 'se-pisan', a: rotulos[i]?.id ?? '', b: rotulos[j]?.id ?? '' });
      }
    }
  });
  return [...fuera, ...pisadas];
}

export interface PeticionDeLlamada {
  /** La pieza a la que se refiere. */
  readonly ancla: Caja;
  readonly medida: { readonly ancho: number; readonly alto: number };
  /** Lo que ni el rótulo ni su línea pueden tapar. */
  readonly ocupado: readonly Caja[];
  readonly lienzo: Caja;
  /** Separación entre la pieza y el rótulo; los sitios lejanos se prueban en múltiplos de ella. */
  readonly distancia: number;
}

export interface Llamada {
  readonly caja: Caja;
  /** La línea va de un punto del borde de la pieza a uno del borde del rótulo. */
  readonly desde: Punto;
  readonly hasta: Punto;
}

/** Cuántas veces la distancia se aleja como mucho un rótulo de su pieza. */
const ANILLOS = 8;

type Lado = readonly [horizontal: -1 | 0 | 1, vertical: -1 | 0 | 1];
/** A la derecha primero, como se leen las llamadas; luego los otros lados y al final las esquinas. */
const LADOS: readonly Lado[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [-1, 1],
];

/** Punto de una caja en un lado: -1 el borde inicial, 0 el centro, 1 el final. */
function enLado(caja: Caja, [h, v]: Lado): Punto {
  const { x, y } = centro(caja);
  return {
    x: h === 0 ? x : h > 0 ? derechaDe(caja) : caja.x,
    y: v === 0 ? y : v > 0 ? bajoDe(caja) : caja.y,
  };
}

function candidata({ ancla, medida }: PeticionDeLlamada, lado: Lado, separacion: number): Llamada {
  const [h, v] = lado;
  const desde = enLado(ancla, lado);
  // El rótulo se apoya en el punto opuesto de su propia caja.
  const hasta = { x: desde.x + h * separacion, y: desde.y + v * separacion };
  const x = h === 0 ? hasta.x - medida.ancho / 2 : h > 0 ? hasta.x : hasta.x - medida.ancho;
  const y = v === 0 ? hasta.y - medida.alto / 2 : v > 0 ? hasta.y : hasta.y - medida.alto;
  return { caja: { x, y, ancho: medida.ancho, alto: medida.alto }, desde, hasta };
}

/** El primer sitio libre alrededor de la pieza, del más cercano al más lejano; `null` si no hay. */
export function colocarLlamada(peticion: PeticionDeLlamada): Llamada | null {
  const { ocupado, lienzo, distancia, ancla } = peticion;
  for (let anillo = 1; anillo <= ANILLOS; anillo += 1) {
    for (const lado of LADOS) {
      const llamada = candidata(peticion, lado, distancia * anillo);
      const libre =
        contiene(lienzo, llamada.caja) &&
        !seSolapan(llamada.caja, ancla) &&
        ocupado.every(
          (otra) => !seSolapan(llamada.caja, otra) && !segmentoCruzaCaja(llamada.desde, llamada.hasta, otra),
        );
      if (libre) return llamada;
    }
  }
  return null;
}
