/**
 * Cuántas erratas separan lo que escribe el lector de una palabra del libro.
 *
 * Una errata es una letra cambiada, puesta o quitada, o dos letras contiguas intercambiadas («lamprot»).
 * Solo interesa saber si hay pocas, así que la cuenta se detiene al pasar del tope: comparar con miles
 * de palabras en cada pulsación cuesta poco si casi todas se descartan en las primeras letras.
 */

/** La fila `i` de la tabla de distancias: cuánto cuesta llegar de las `i` primeras letras a cada principio. */
type Fila = readonly number[];

const en = (fila: Fila, posicion: number, siNoHay: number): number => fila[posicion] ?? siNoHay;

/**
 * Última fila de la tabla, o `null` si ya en alguna fila todo pasaba del tope (entonces ninguna
 * fila posterior puede bajar de él). Fuera de la diagonal ancha `tope` no hace falta calcular: allí la
 * distancia es al menos la diferencia de largos.
 */
function ultimaFila(escrito: string, palabra: string, tope: number): Fila | null {
  const pasado = tope + 1;
  const ancho = palabra.length + 1;
  // Tres filas que se van turnando: crear una por letra era lo que más tiempo se llevaba.
  let antepenultima = new Array<number>(ancho).fill(pasado);
  let anterior = Array.from({ length: ancho }, (_, j) => Math.min(j, pasado));
  let fila = new Array<number>(ancho);
  for (let i = 1; i <= escrito.length; i += 1) {
    fila.fill(pasado);
    fila[0] = Math.min(i, pasado);
    let menor = fila[0];
    for (let j = Math.max(1, i - tope); j <= Math.min(palabra.length, i + tope); j += 1) {
      const cambio = escrito[i - 1] === palabra[j - 1] ? 0 : 1;
      let valor = Math.min(
        en(anterior, j, pasado) + 1,
        en(fila, j - 1, pasado) + 1,
        en(anterior, j - 1, pasado) + cambio,
      );
      // En la primera letra de cualquiera de las dos no hay ninguna anterior, y nada es igual a eso.
      if (escrito[i - 1] === palabra[j - 2] && escrito[i - 2] === palabra[j - 1]) {
        valor = Math.min(valor, en(antepenultima, j - 2, pasado) + 1);
      }
      fila[j] = Math.min(valor, pasado);
      menor = Math.min(menor, valor);
    }
    if (menor > tope) return null;
    [antepenultima, anterior, fila] = [anterior, fila, antepenultima];
  }
  return anterior;
}

/** Erratas entre dos palabras enteras; si son más de `tope`, `tope + 1`. */
export function distanciaHasta(una: string, otra: string, tope: number): number {
  if (Math.abs(una.length - otra.length) > tope) return tope + 1;
  const ultima = ultimaFila(una, otra, tope);
  return ultima === null ? tope + 1 : en(ultima, otra.length, tope + 1);
}

/**
 * Erratas entre lo escrito y el principio de la palabra que mejor encaja: quien escribe «virtaul»
 * todavía puede estar camino de «virtualización». Si son más de `tope`, `tope + 1`.
 */
export function distanciaAlPrincipio(escrito: string, palabra: string, tope: number): number {
  const ultima = ultimaFila(escrito, palabra, tope);
  return ultima === null ? tope + 1 : Math.min(...ultima);
}
