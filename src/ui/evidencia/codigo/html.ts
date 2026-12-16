/**
 * El HTML de las líneas de código, escrito a mano y no con componentes: dentro de `<pre>` cada espacio
 * cuenta, y así ninguno se cuela entre dos etiquetas.
 *
 * El número de cada línea va en `data-n` y lo pinta la hoja de estilos: no se copia al seleccionar el
 * código ni lo lee un lector de pantalla línea a línea. Cada línea acaba en un salto, dentro de su texto,
 * para que el código se lea bien incluso sin estilos.
 */
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import type { TrozoColoreado } from './colorear.ts';
import type { TrozoMarcado } from './marcar.ts';

const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export function escapar(texto: string): string {
  return texto.replace(/[&<>"]/gu, (caracter) => ESCAPES[caracter] ?? caracter);
}

export function trozosHtml(trozos: readonly (TrozoColoreado | TrozoMarcado)[]): string {
  return trozos
    .map((trozo) => {
      const texto = escapar(trozo.texto);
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
    ...(linea.id == null ? [] : [`id="${escapar(linea.id)}"`]),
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

const ETIQUETAS = { codigo: 'code', enfasis: 'em', fuerza: 'strong' } as const;

/**
 * Un texto de los datos (el título de un paso, por ejemplo) con el marcado mínimo del libro. Los
 * términos se escriben con su texto: aquí no hay glosario al que enlazar.
 */
export function marcadoHtml(fuente: string): string {
  const { fragmentos, errores } = analizarMarcado(fuente);
  if (errores.length > 0) throw new Error(`El marcado de «${fuente}» está mal: ${errores.join('; ')}`);
  return fragmentos
    .map((fragmento) => {
      if (fragmento.clase === 'termino') return escapar(fragmento.texto ?? fragmento.id);
      if (fragmento.clase === 'texto') return escapar(fragmento.texto);
      const etiqueta = ETIQUETAS[fragmento.clase];
      return `<${etiqueta}>${escapar(fragmento.texto)}</${etiqueta}>`;
    })
    .join('');
}

/**
 * Una orden de terminal que puede partirse en varias líneas, pero solo entre argumentos: el navegador
 * partiría también detrás de cada guion, y «-Wall» acabaría en dos líneas.
 */
export function ordenHtml(orden: string): string {
  return orden.replace(/[^\s]+/gu, (argumento) => `<span class="argumento">${escapar(argumento)}</span>`);
}
