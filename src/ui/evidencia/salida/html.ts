/**
 * El HTML de las líneas de una salida, escrito a mano por la misma razón que el del código: dentro de
 * `<pre>` cada espacio cuenta.
 *
 * El lugar de un error en nuestro código es un botón que abre, encima, las líneas de alrededor; el de
 * una biblioteca se queda como texto, y su línea se atenúa para que destaque lo nuestro.
 */
import { escapar } from '../codigo/html.ts';
import { columnaTras, piezasDe, RAYA, tablaDe } from './columnas.ts';
import type { Hueco, Tabla } from './columnas.ts';
import type { LineaDeDiagnostico } from './diagnosticos.ts';

/** La palabra que dice la gravedad, justo antes de sus dos puntos. */
const GRAVEDAD = /(?<=^|[\s:])(?:fatal error|runtime error|error|warning)(?=(?:\[E\d+\])?:)/u;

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

/** Dónde empieza lo escrito: en el código que cita un compilador, detrás del número y de la raya. */
function sangria({ texto, clase }: LineaDeDiagnostico): number {
  const citada = clase === 'extracto' || clase === 'marca';
  const [antes = ''] = (citada ? /^\s*\d*\s*\|?\s*/u : /^\s*/u).exec(texto) ?? [];
  return columnaTras(antes);
}

/** Cómo se pinta una línea según lo que tiene alrededor. */
export interface EnSuSitio {
  /** Va en columna con las de al lado: no se parte nunca. */
  readonly fila: boolean;
  readonly huecos: readonly Hueco[];
  /** En la primera de una tabla que puede no caber, la hoja que se abre con la tabla entera. */
  readonly despliega?: string | undefined;
}

const SUELTA: EnSuSitio = { fila: false, huecos: [] };

/**
 * Un blanco que se encoge, o un tabulador, con los mismos espacios que escribió el programa dentro. Un tabulador no
 * puede quedarse suelto: la sangría francesa mueve las paradas del navegador.
 */
const blancoHtml = (texto: string, fijas: number, sobran: number): string =>
  `<i class="sl-blanco" style="--f:${fijas}${sobran > 0 ? `;--s:${sobran}` : ''}">${texto}</i>`;

/** `destino` da el identificador de lo que se abre al pulsar un lugar, o `null` si no hay nada que abrir. */
export function lineaDeSalidaHtml(
  linea: LineaDeDiagnostico,
  destino: (archivo: string, linea: number) => string | null,
  { fila, huecos, despliega }: EnSuSitio = SUELTA,
): string {
  const { texto, clase, ubicacion, propia } = linea;
  const raya = RAYA.test(texto);
  const seParte = !fila && !raya;
  const dentro = seParte ? sangria(linea) : 0;
  const atributos = [
    `class="sl" data-clase="${clase}"`,
    ...(ubicacion === null ? [] : [propia ? 'data-propia' : 'data-ajena']),
    ...(fila ? ['data-fila'] : []),
    ...(raya
      ? ['data-raya data-auditoria="permite-recorte: raya decorativa cortada al ancho de la columna"']
      : []),
    ...(dentro > 0 ? [`style="--sangria:${dentro}"`] : []),
  ].join(' ');
  const literal = !seParte || clase === 'extracto' || clase === 'marca';
  const letras = literal ? escapar : clase === 'titular' ? conGravedad : prosa;
  const pintar = (trozo: string, desde: number): string =>
    piezasDe(trozo, huecos, columnaTras(texto.slice(0, desde)))
      .map((pieza) =>
        pieza.clase === 'letras' ? letras(pieza.texto) : blancoHtml(pieza.texto, pieza.fijas, pieza.sobran),
      )
      .join('');
  const abre =
    propia && typeof ubicacion?.linea === 'number' ? destino(ubicacion.archivo, ubicacion.linea) : null;
  const contenido =
    ubicacion === null || abre === null
      ? pintar(texto, 0)
      : `${pintar(texto.slice(0, ubicacion.desde), 0)}<button type="button" class="sl-lugar" popovertarget="${escapar(abre)}">${escapar(texto.slice(ubicacion.desde, ubicacion.hasta))}</button>${pintar(texto.slice(ubicacion.hasta), ubicacion.hasta)}`;
  const doblez =
    despliega === undefined
      ? ''
      : `<button type="button" class="sl-doblez" popovertarget="${escapar(despliega)}" aria-label="Desplegar la salida entera"></button>`;
  return `<span ${atributos}>${contenido}${doblez}\n</span>`;
}

/** Lo que se ve de una salida: sus líneas y, si van en columnas, lo que la hoja de estilos necesita para que quepan. */
export interface Vista {
  readonly html: string;
  readonly estilo: string | undefined;
}

/** La tabla de una salida, si la tiene. El código que cita un compilador no entra en ella. */
export const tablaDeSalida = (lineas: readonly LineaDeDiagnostico[]): Tabla | null =>
  tablaDe(
    lineas.map(({ texto }) => texto),
    (numero) => lineas[numero]?.clase === 'texto' && lineas[numero].ubicacion === null,
  );

/** Por dónde se dobla: detrás de la última columna que cabe. Si no cabe ni la primera, por donde llegue la hoja. */
function porDonde({ dobleces, letras }: Tabla): string {
  const enteras = dobleces.map((hasta) => `min(${hasta}ch, (var(--llega) - ${hasta}ch) * 9999)`);
  const ninguna = `min(round(down, var(--llega), 1ch), (${dobleces[0] ?? letras}ch - var(--llega)) * 9999)`;
  return `max(${[...enteras, ninguna].join(', ')})`;
}

/** Las líneas desde una hasta otra, sin contarla. `hoja` es donde está la salida entera, si puede no caber. */
export function vistaDe(
  lineas: readonly LineaDeDiagnostico[],
  tabla: Tabla | null,
  destino: (archivo: string, linea: number) => string | null,
  {
    desde = 0,
    hasta = lineas.length,
    hoja,
  }: { desde?: number; hasta?: number; hoja?: string | undefined } = {},
): Vista {
  let despliega = hoja;
  const html = lineas.slice(desde, hasta).map((linea, i) => {
    const numero = desde + i;
    const fila = tabla?.filas.has(numero) === true;
    const huecos = tabla?.seJuntan.has(numero) === true ? tabla.huecos : [];
    const pintada = lineaDeSalidaHtml(linea, destino, {
      fila,
      huecos,
      despliega: fila ? despliega : undefined,
    });
    if (fila) despliega = undefined;
    return pintada;
  });
  const estilo =
    tabla === null
      ? undefined
      : `--letras:${tabla.letras};--sobran:${Math.max(1, tabla.sobran)};--dobla:${porDonde(tabla)}`;
  return { html: html.join(''), estilo };
}
