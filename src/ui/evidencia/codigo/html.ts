/**
 * El HTML de las líneas de código, escrito a mano y no con componentes: dentro de `<pre>` cada espacio
 * cuenta, y así ninguno se cuela entre dos etiquetas.
 *
 * El número de cada línea va en `data-n` y lo pinta la hoja de estilos: no se copia al seleccionar el
 * código ni lo lee un lector de pantalla línea a línea. Cada línea acaba en un salto, dentro de su texto,
 * para que el código se lea bien incluso sin estilos.
 */
import type { TrozoColoreado } from './colorear.ts';
import type { TrozoMarcado } from './marcar.ts';

const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export function escapar(texto: string): string {
  return texto.replace(/[&<>"]/gu, (caracter) => ESCAPES[caracter] ?? caracter);
}

/** El navegador parte una línea detrás de cada guion, y la flecha de `p->x` es una sola cosa. */
const sinPartirFlechas = (html: string): string =>
  html.replaceAll('-&gt;', '<span class="junto">-&gt;</span>');

export function trozosHtml(trozos: readonly (TrozoColoreado | TrozoMarcado)[]): string {
  return trozos
    .map((trozo) => {
      const texto = sinPartirFlechas(escapar(trozo.texto));
      const coloreado = trozo.clase === null ? texto : `<span class="tk-${trozo.clase}">${texto}</span>`;
      return 'marcado' in trozo && trozo.marcado
        ? `<mark class="codigo-palabra">${coloreado}</mark>`
        : coloreado;
    })
    .join('');
}

export interface LineaParaPintar {
  readonly numero: number;
  readonly trozos: readonly (TrozoColoreado | TrozoMarcado)[];
  readonly resaltada?: boolean;
  readonly llamada?: number | null;
  readonly cambio?: 'igual' | 'quitada' | 'anadida';
  readonly id?: string | null;
}

const AVISO_DE_CAMBIO = { quitada: 'Línea quitada. ', anadida: 'Línea añadida. ' } as const;

export interface ComoPintar {
  /** El bloque tiene llamadas: todas sus líneas reservan la columna, tengan llamada o no. */
  readonly conLlamadas?: boolean;
}

export function lineaHtml(linea: LineaParaPintar, { conLlamadas = false }: ComoPintar = {}): string {
  const etiqueta = linea.resaltada === true ? 'mark' : 'span';
  const cambio = linea.cambio === undefined || linea.cambio === 'igual' ? null : linea.cambio;
  const llamada = linea.llamada ?? null;
  const columna =
    llamada !== null
      ? `<span class="linea-llamada" aria-hidden="true"><span>${llamada}</span></span>`
      : conLlamadas
        ? '<span class="linea-llamada" aria-hidden="true"></span>'
        : '';
  const atributos = [
    'class="linea"',
    `data-n="${linea.numero}"`,
    ...(typeof linea.id === 'string' ? [`id="${escapar(linea.id)}"`] : []),
    ...(cambio === null ? [] : [`data-cambio="${cambio}"`]),
  ].join(' ');
  const paraElLector = `${cambio === null ? '' : AVISO_DE_CAMBIO[cambio]}${llamada === null ? '' : `Llamada ${llamada}. `}`;
  return [
    `<${etiqueta} ${atributos}>`,
    columna,
    paraElLector === '' ? '' : `<span class="solo-lector">${paraElLector}</span>`,
    `<span class="linea-codigo">${trozosHtml(linea.trozos)}\n</span>`,
    `</${etiqueta}>`,
  ].join('');
}

/** Un espacio por el que no se parte la línea. */
const SIN_CORTE = '\u00a0';

/**
 * Datos seguidos: «Terminó con el código 1 · gcc 15.2.0». El separador va pegado a lo anterior, para que
 * ninguna línea empiece por él, y la última palabra de cada parte va pegada a la penúltima: «código 1»,
 * «gcc 15.2.0» o «15 errores» no se separan.
 */
export function enumeracionHtml(partes: readonly string[], separador: string): string {
  return partes.map((parte) => escapar(parte.replace(/ (\S+)$/u, `${SIN_CORTE}$1`))).join(separador);
}

/**
 * Una orden de terminal que puede partirse en varias líneas, pero solo entre argumentos: el navegador
 * partiría también detrás de cada guion, y «-Wall» acabaría en dos líneas.
 */
export function ordenHtml(orden: string): string {
  return orden.replace(/[^\s]+/gu, (argumento) => `<span class="argumento">${escapar(argumento)}</span>`);
}
