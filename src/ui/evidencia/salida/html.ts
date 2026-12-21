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

/**
 * Cambia los tabuladores por los espacios que ocuparían en un terminal. Hace falta en lo que se parte:
 * la sangría francesa mueve las paradas de tabulación del navegador. Va por trozos, contando columnas.
 */
function sinTabuladores(trozos: readonly string[]): string[] {
  let columna = 0;
  return trozos.map((trozo) =>
    trozo.replace(/\t|[^\t]+/gu, (pieza) => {
      if (pieza !== '\t') {
        columna += Array.from(pieza).length;
        return pieza;
      }
      const espacios = TABULADOR - (columna % TABULADOR);
      columna += espacios;
      return ' '.repeat(espacios);
    }),
  );
}

/** Lo que el programa escribe alineado en columnas (un desensamblado, una tabla) no se parte. */
const EN_COLUMNAS = /\S(?: {2,}|\t)\S/u;
/** Una raya de adorno, como la que abre los informes de los sanitizadores. */
const RAYA = /^\s*([=\-~*#_])\1{7,}\s*$/u;

/** `destino` da el identificador de lo que se abre al pulsar un lugar, o `null` si no hay nada que abrir. */
export function lineaDeSalidaHtml(
  linea: LineaDeDiagnostico,
  destino: (archivo: string, linea: number) => string | null,
): string {
  const { texto, clase, ubicacion, propia } = linea;
  const literal = clase === 'extracto' || clase === 'marca';
  const raya = RAYA.test(texto);
  const columnas = clase === 'texto' && !raya && (texto.includes('\t') || EN_COLUMNAS.test(texto));
  const seParte = !literal && !columnas && !raya;
  const atributos = [
    `class="sl" data-clase="${clase}"`,
    ...(ubicacion === null ? [] : [propia ? 'data-propia' : 'data-ajena']),
    ...(columnas ? ['data-columnas'] : []),
    ...(raya
      ? ['data-raya data-auditoria="permite-recorte: raya decorativa cortada al ancho de la columna"']
      : []),
    ...(seParte && sangria(texto) > 0 ? [`style="--sangria:${sangria(texto)}"`] : []),
  ].join(' ');
  const pintar = !seParte ? escapar : clase === 'titular' ? conGravedad : prosa;
  const abre =
    propia && typeof ubicacion?.linea === 'number' ? destino(ubicacion.archivo, ubicacion.linea) : null;
  const partes =
    ubicacion === null || abre === null
      ? [texto]
      : [
          texto.slice(0, ubicacion.desde),
          texto.slice(ubicacion.desde, ubicacion.hasta),
          texto.slice(ubicacion.hasta),
        ];
  const [antes = '', lugar = '', despues = ''] = seParte ? sinTabuladores(partes) : partes;
  const contenido =
    abre === null || partes.length === 1
      ? pintar(antes)
      : `${pintar(antes)}<button type="button" class="sl-lugar" popovertarget="${escapar(abre)}">${escapar(lugar)}</button>${pintar(despues)}`;
  return `<span ${atributos}>${contenido}\n</span>`;
}
