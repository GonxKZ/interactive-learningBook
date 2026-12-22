/**
 * Qué filas de una lista virtual hay que dibujar.
 *
 * Las filas no miden lo mismo: un título largo ocupa tres líneas y uno corto, una. Mientras una fila
 * no se ha dibujado se supone que mide lo estimado; al dibujarla se mide y se corrige. Las alturas se
 * guardan en un árbol de Fenwick, así que corregir una fila y preguntar qué fila hay a cierta altura
 * cuestan unos pocos pasos, haya diez filas o dos mil.
 */

export interface Alturas {
  readonly cuantas: number;
  /** La altura de cada fila, medida o estimada. */
  readonly propias: Float64Array;
  /** El árbol: `arbol[i]` suma las alturas de un tramo de filas que acaba en la `i - 1`. */
  readonly arbol: Float64Array;
}

/** El bit más bajo de `i`: cuántas filas suma `arbol[i]`. */
const bajo = (i: number): number => i & -i;

export function crearAlturas(cuantas: number, estimada: number): Alturas {
  const propias = new Float64Array(cuantas).fill(estimada);
  const arbol = new Float64Array(cuantas + 1);
  for (let i = 1; i <= cuantas; i += 1) {
    arbol[i] = (arbol[i] ?? 0) + estimada;
    const padre = i + bajo(i);
    if (padre <= cuantas) arbol[padre] = (arbol[padre] ?? 0) + (arbol[i] ?? 0);
  }
  return { cuantas, propias, arbol };
}

/** Apunta lo que mide de verdad la fila `fila`. */
export function medir(alturas: Alturas, fila: number, altura: number): void {
  const antes = alturas.propias[fila];
  if (antes === undefined || antes === altura) return;
  alturas.propias[fila] = altura;
  for (let i = fila + 1; i <= alturas.cuantas; i += bajo(i)) {
    alturas.arbol[i] = (alturas.arbol[i] ?? 0) + altura - antes;
  }
}

/** Lo que miden juntas las filas anteriores a `fila`, o sea, dónde empieza `fila`. */
export function arribaDe(alturas: Alturas, fila: number): number {
  let suma = 0;
  for (let i = Math.min(fila, alturas.cuantas); i > 0; i -= bajo(i)) suma += alturas.arbol[i] ?? 0;
  return suma;
}

export function alturaTotal(alturas: Alturas): number {
  return arribaDe(alturas, alturas.cuantas);
}

/**
 * La fila que ocupa la altura `y`. Por encima de la primera da la primera, y por debajo de la última,
 * la última. Baja por el árbol buscando cuántas filas caben enteras por encima de `y`.
 */
export function filaEn(alturas: Alturas, y: number): number {
  let fila = 0;
  let queda = y;
  for (let paso = 2 ** Math.floor(Math.log2(Math.max(1, alturas.cuantas))); paso >= 1; paso /= 2) {
    const tramo = alturas.arbol[fila + paso];
    if (tramo !== undefined && tramo <= queda) {
      fila += paso;
      queda -= tramo;
    }
  }
  return Math.max(0, Math.min(fila, alturas.cuantas - 1));
}

/** Las filas que tocan el tramo visible, de `desde` a `hasta`, más `margen` por cada lado. `fin` no entra. */
export function ventana(
  alturas: Alturas,
  desde: number,
  hasta: number,
  margen: number,
): { readonly inicio: number; readonly fin: number } {
  if (alturas.cuantas === 0) return { inicio: 0, fin: 0 };
  return {
    inicio: Math.max(0, filaEn(alturas, desde) - margen),
    fin: Math.min(alturas.cuantas, filaEn(alturas, Math.max(desde, hasta)) + 1 + margen),
  };
}
