/**
 * Lo que ve el lector no siempre está escrito igual en el archivo: un escape (`\*`), la sangría de una
 * línea de continuación o una entidad (`&lt;`) ocupan sitio y no se ven. Para que cada aviso apunte al
 * carácter exacto, el texto visible se coloca sobre el escrito buscando cada carácter un poco más
 * adelante, y se parte en tramos seguidos.
 */

export interface TramoVisible {
  readonly texto: string;
  /** Posición en el archivo del primer carácter. */
  readonly inicio: number;
}

/** Los escapes de una cadena que no se parecen a lo que valen: un salto de línea, `\u202F`. */
const ESCAPE = /^\\(?:u\{([0-9a-f]+)\}|u([0-9a-f]{4})|x([0-9a-f]{2})|([nrt]))/iu;
const DE_CONTROL: ReadonlyMap<string, string> = new Map([
  ['n', '\n'],
  ['r', '\r'],
  ['t', '\t'],
]);

/** Cuánto ocupa el carácter si en esa posición está escrito con un escape; cero si no lo está. */
function largoDelEscape(caracter: string, escrito: string): number {
  const escape = ESCAPE.exec(escrito);
  if (escape === null) return 0;
  const codigo = escape[1] ?? escape[2] ?? escape[3];
  const vale =
    codigo === undefined
      ? DE_CONTROL.get(escape[4] ?? '')
      : String.fromCodePoint(Number.parseInt(codigo, 16));
  return vale === caracter ? escape[0].length : 0;
}

/** Hasta dónde se busca un carácter antes de darlo por transformado. */
const VENTANA = 32;

export function alinear(visible: string, fuente: string, desde: number): TramoVisible[] {
  const tramos: { texto: string; inicio: number }[] = [];
  let siguiente = desde;
  for (const caracter of visible) {
    const escrito = fuente.slice(siguiente, siguiente + VENTANA);
    const escape = largoDelEscape(caracter, escrito);
    const encontrado = escape > 0 ? 0 : escrito.indexOf(caracter);
    const posicion = encontrado === -1 ? siguiente : siguiente + encontrado;
    const ultimo = tramos.at(-1);
    if (ultimo !== undefined && ultimo.inicio + ultimo.texto.length === posicion) ultimo.texto += caracter;
    else tramos.push({ texto: caracter, inicio: posicion });
    siguiente = posicion + (escape > 0 ? escape : caracter.length);
  }
  return tramos;
}

/** Dónde está en el archivo cada carácter del texto. */
export const sitiosDe = (visible: string, fuente: string, desde: number): number[] =>
  alinear(visible, fuente, desde).flatMap(({ texto, inicio }) =>
    Array.from({ length: texto.length }, (_, indice) => inicio + indice),
  );
