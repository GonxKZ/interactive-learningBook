/**
 * El HTML de las líneas de una salida, escrito a mano por la misma razón que el del código: dentro de
 * `<pre>` cada espacio cuenta.
 *
 * El lugar de un error en nuestro código es un botón que abre, encima, las líneas de alrededor; el de
 * una biblioteca se queda como texto, y su línea se atenúa para que destaque lo nuestro.
 */
import { escapar } from '../codigo/html.ts';
import type { LineaDeDiagnostico } from './diagnosticos.ts';

/** La palabra que dice la gravedad, justo antes de sus dos puntos. */
const GRAVEDAD = /(?<=^|[\s:])(?:fatal error|runtime error|error|warning)(?=(?:\[E\d+\])?:)/u;
/** Un terminal salta de ocho en ocho con cada tabulador. */
const TABULADOR = 8;

/**
 * Texto que se parte al ancho de la columna. El navegador partiría también detrás de cada guion
 * («heap-use-after-» arriba, «free» abajo): las palabras con guiones van enteras.
 */
function prosa(texto: string): string {
  return texto.replace(/[^\s]+/gu, (palabra) =>
    palabra.includes('-') ? `<span class="argumento">${escapar(palabra)}</span>` : escapar(palabra),
  );
}

function conGravedad(texto: string): string {
  const encaje = GRAVEDAD.exec(texto);
  if (encaje === null) return prosa(texto);
  const fin = encaje.index + encaje[0].length;
  return `${prosa(texto.slice(0, encaje.index))}<strong class="sl-gravedad">${encaje[0]}</strong>${prosa(texto.slice(fin))}`;
}

/** Las columnas que ocupa el blanco del principio. */
function sangria(texto: string): number {
  let columna = 0;
  for (const caracter of texto) {
    if (caracter === ' ') columna += 1;
    else if (caracter === '\t') columna += TABULADOR - (columna % TABULADOR);
    else break;
  }
  return columna;
}

/** Lo que el programa escribe alineado en columnas (un desensamblado, una tabla) no se parte. */
const EN_COLUMNAS = /\S(?: {2,}|\t)\S/u;

/** `destino` da el identificador de lo que se abre al pulsar un lugar, o `null` si no hay nada que abrir. */
export function lineaDeSalidaHtml(
  linea: LineaDeDiagnostico,
  destino: (archivo: string, linea: number) => string | null,
): string {
  const { texto, clase, ubicacion, propia } = linea;
  const literal = clase === 'extracto' || clase === 'marca';
  const columnas = clase === 'texto' && EN_COLUMNAS.test(texto);
  const seParte = !literal && !columnas;
  const atributos = [
    `class="sl" data-clase="${clase}"`,
    ...(ubicacion === null ? [] : [propia ? 'data-propia' : 'data-ajena']),
    ...(columnas ? ['data-columnas'] : []),
    ...(seParte && sangria(texto) > 0 ? [`style="--sangria:${sangria(texto)}"`] : []),
  ].join(' ');
  const pintar = !seParte ? escapar : clase === 'titular' ? conGravedad : prosa;
  const abre = propia && ubicacion?.linea != null ? destino(ubicacion.archivo, ubicacion.linea) : null;
  const contenido =
    ubicacion === null || abre === null
      ? pintar(texto)
      : `${pintar(texto.slice(0, ubicacion.desde))}<button type="button" class="sl-lugar" popovertarget="${escapar(abre)}">${escapar(
          texto.slice(ubicacion.desde, ubicacion.hasta),
        )}</button>${pintar(texto.slice(ubicacion.hasta))}`;
  return `<span ${atributos}>${contenido}\n</span>`;
}
