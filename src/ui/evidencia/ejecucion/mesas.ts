/**
 * Las mesas que se imprimen de una ejecución: una para cada tamaño de página en el que el dibujo cambia.
 *
 * El dibujo va en un solo bloque con el código en curso, la frase y el hilo de los pasos, y ese bloque tiene que
 * caber en una página del libro. El alto de la página lo dicta la ventana, que al construir no se conoce: por eso se
 * imprime para tres altos, y la hoja de estilos enseña el que toca. Si dos salen iguales, se imprime uno.
 */
import { Disposicion } from './escena.ts';
import type { Historia } from './cambios.ts';

/** Con la pila y el montón uno al lado del otro, o uno encima del otro. */
export type Reparto = 'fila' | 'columna';
export type Alto = 'alta' | 'media' | 'baja';

/** Lo que mide como poco la caja de texto en cada caso, en rem. Los cortes de `ejecucion.css` salen de aquí. */
const CAJAS: Readonly<Record<Reparto, Readonly<Record<Alto, number>>>> = {
  fila: { alta: 41, media: 35, baja: 30.5 },
  columna: { alta: 41, media: 35, baja: 31.2 },
};
const ALTOS = ['alta', 'media', 'baja'] as const;

/** Letras que caben en un renglón de la frase, contando con que al partir por palabras siempre sobra algo. */
const LETRAS: Readonly<Record<Reparto, number>> = { fila: 52, columna: 40 };
/** En rem: el renglón de la frase, el del código, los pasos y lo que separa unas cosas de otras. */
const RENGLON_DE_FRASE: Readonly<Record<Reparto, number>> = { fila: 1.7, columna: 1.6 };
const RENGLON_DE_CODIGO = 1.5;
const PASOS = 2.75;
const SEPARACIONES = 1.5;
/** Los renglones de código que se ven siempre que se pueda. */
const RENGLONES_DE_CODIGO = 3;

export const renglonesDeFrase = (letras: number, reparto: Reparto): number =>
  Math.max(2, Math.ceil(letras / LETRAS[reparto]));

/** Lo que queda para el dibujo en una página, en cuartos de rem. */
export function topeDe(reparto: Reparto, alto: Alto, letras: number): number {
  const loDemas =
    RENGLONES_DE_CODIGO * RENGLON_DE_CODIGO +
    renglonesDeFrase(letras, reparto) * RENGLON_DE_FRASE[reparto] +
    PASOS +
    SEPARACIONES;
  return Math.floor((CAJAS[reparto][alto] - loDemas) * 4);
}

export interface MesaImpresa {
  /** Para qué páginas vale: `fila-alta`, `columna-baja`. */
  readonly cabe: readonly string[];
  readonly enFila: boolean;
  readonly tope: number;
  readonly disposicion: Disposicion;
}

/** De la página más alta a la más baja. Mientras lo dibujado para una quepa en la siguiente, vale para las dos. */
export function mesasDe(historia: Historia, letras: number): readonly MesaImpresa[] {
  return (['fila', 'columna'] as const).flatMap((reparto) => {
    const mesas: MesaImpresa[] = [];
    for (const alto of ALTOS) {
      const cual = `${reparto}-${alto}`;
      const tope = topeDe(reparto, alto, letras);
      const previa = mesas.at(-1);
      if (previa !== undefined && previa.disposicion.alto <= tope) {
        mesas[mesas.length - 1] = { ...previa, cabe: [...previa.cabe, cual] };
        continue;
      }
      const enFila = reparto === 'fila';
      const disposicion = new Disposicion(historia, { enFila, conBytes: false, alto: tope });
      mesas.push({ cabe: [cual], enFila, tope, disposicion });
    }
    return mesas;
  });
}
