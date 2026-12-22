/**
 * Cómo se lee un bloque antes de revisarlo.
 *
 * Las reglas buscan en cadenas, y cada posición de esas cadenas tiene que poder volver al archivo. Por
 * eso nada se quita: lo que no se revisa se tapa con espacios del mismo largo. El código, las fórmulas y
 * las direcciones no son prosa y no se revisan nunca. Lo que va entre comillas sí es tipografía del libro,
 * pero no es la voz del autor: puede ser una cita o una palabra que se menciona.
 */
import type { Bloque, Pieza } from './documento.ts';

/** Un trozo de una cadena: desde `inicio` hasta antes de `fin`. */
export interface Tramo {
  readonly inicio: number;
  readonly fin: number;
}

export interface Lectura {
  /** Lo que ve el lector, código incluido. */
  readonly original: string;
  /** Lo mismo con el código, las fórmulas y las direcciones tapados. Ahí se revisa la tipografía. */
  readonly texto: string;
  /** Lo mismo con las citas también tapadas. Ahí se revisa cómo escribe el autor. */
  readonly voz: string;
  /** Las direcciones que se ven en el texto, como `https://…`. */
  readonly direcciones: readonly Tramo[];
  readonly negritas: readonly Tramo[];
  readonly cursivas: readonly Tramo[];
  /** Las palabras que abren su ficha. */
  readonly enlazados: readonly Tramo[];
  /** Posición en el archivo del carácter que ocupa `indice` en el texto. */
  readonly enArchivo: (indice: number) => number;
  /** Posición en el archivo justo después del carácter anterior a `indice`: el final de un tramo. */
  readonly finEnArchivo: (indice: number) => number;
}

const DIRECCION = /(?:https?:\/\/|www\.)[^\s<>«»"“”]+/giu;
const COLA_DE_DIRECCION = /[.,;:!?)\]]+$/u;

export function tapar(texto: string, tramos: Iterable<Tramo>): string {
  let resultado = texto;
  for (const { inicio, fin } of tramos) {
    resultado = resultado.slice(0, inicio) + ' '.repeat(fin - inicio) + resultado.slice(fin);
  }
  return resultado;
}

function direcciones(texto: string): Tramo[] {
  return [...texto.matchAll(DIRECCION)].map((encontrada) => ({
    inicio: encontrada.index,
    fin: encontrada.index + encontrada[0].replace(COLA_DE_DIRECCION, '').length,
  }));
}

const CIERRES: ReadonlyMap<string, string> = new Map([
  ['«', '»'],
  ['“', '”'],
  ['‘', '’'],
]);
const ANTES_DE_ABRIR = /[\s([«“‘]/u;
const LETRA = /[\p{L}\p{N}]/u;
const DESPUES_DE_CERRAR = /[\s.,;:!?)\]»”’]/u;

/** Una comilla simple recta abre si va pegada a la palabra siguiente y no a la anterior: «'sí'», no «d'Alembert». */
function abreComillaSimple(texto: string, indice: number): boolean {
  const anterior = texto.charAt(indice - 1);
  return (anterior === '' || ANTES_DE_ABRIR.test(anterior)) && LETRA.test(texto.charAt(indice + 1));
}

function cierraComillaSimple(texto: string, indice: number): boolean {
  const siguiente = texto.charAt(indice + 1);
  return siguiente === '' || DESPUES_DE_CERRAR.test(siguiente);
}

/** Los tramos entre comillas del nivel exterior, con sus comillas. Las que no se cierran no cuentan. */
export function citas(texto: string): Tramo[] {
  const tramos: Tramo[] = [];
  const abiertas: { readonly cierre: string; readonly inicio: number }[] = [];
  for (let indice = 0; indice < texto.length; indice += 1) {
    const caracter = texto.charAt(indice);
    const ultima = abiertas.at(-1);
    const cierre = CIERRES.get(caracter);
    if (ultima?.cierre === caracter && (caracter !== "'" || cierraComillaSimple(texto, indice))) {
      abiertas.pop();
      if (abiertas.length === 0) tramos.push({ inicio: ultima.inicio, fin: indice + 1 });
    } else if (cierre !== undefined) {
      abiertas.push({ cierre, inicio: indice });
    } else if (
      ultima === undefined &&
      (caracter === '"' || (caracter === "'" && abreComillaSimple(texto, indice)))
    ) {
      abiertas.push({ cierre: caracter, inicio: indice });
    }
  }
  return tramos;
}

/** Junta los tramos que se tocan: dos piezas en negrita seguidas son una sola negrita. */
function unir(tramos: readonly Tramo[]): Tramo[] {
  const unidos: Tramo[] = [];
  for (const tramo of tramos) {
    const ultimo = unidos.at(-1);
    if (ultimo?.fin === tramo.inicio) unidos[unidos.length - 1] = { inicio: ultimo.inicio, fin: tramo.fin };
    else unidos.push(tramo);
  }
  return unidos;
}

export function leer(bloque: Bloque): Lectura {
  /** Cada pieza con la posición en la que empieza dentro del texto del bloque. */
  const colocadas: { readonly pieza: Pieza; readonly desde: number }[] = [];
  let original = '';
  for (const pieza of bloque.piezas) {
    colocadas.push({ pieza, desde: original.length });
    original += pieza.texto;
  }
  const conMarca = (marca: (pieza: Pieza) => boolean | undefined): Tramo[] =>
    unir(
      colocadas
        .filter(({ pieza }) => marca(pieza) === true)
        .map(({ pieza, desde }) => ({ inicio: desde, fin: desde + pieza.texto.length })),
    );

  const sinProsa = tapar(
    original,
    conMarca((pieza) => pieza.clase !== 'texto'),
  );
  const enlaces = direcciones(sinProsa);
  const texto = tapar(sinProsa, enlaces);

  const enArchivo = (indice: number): number => {
    let elegida: (typeof colocadas)[number] | undefined;
    for (const colocada of colocadas) if (colocada.desde <= indice) elegida = colocada;
    return elegida === undefined ? bloque.inicio : elegida.pieza.inicio + indice - elegida.desde;
  };

  return {
    original,
    texto,
    voz: tapar(texto, citas(texto)),
    direcciones: enlaces,
    negritas: conMarca((pieza) => pieza.negrita),
    cursivas: conMarca((pieza) => pieza.cursiva),
    enlazados: conMarca((pieza) => pieza.enlazada),
    enArchivo,
    finEnArchivo: (indice) => (original === '' ? bloque.fin : enArchivo(indice - 1) + 1),
  };
}
