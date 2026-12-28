/**
 * Cómo se reparte un texto entre las hojas de papel que lo tapan. Una solución larga no va bajo una sola
 * hoja: no cabría en lo que queda de página. Va en tramos, uno por hoja, que se cortan entre dos bloques,
 * y cada tramo puede caer en una página distinta.
 */

/** Etiqueta con sus atributos, aunque lleven un «>» entre comillas. */
const ATRIBUTOS = String.raw`(?:"[^"]*"|'[^']*'|[^'">])*`;
const PIEZA = new RegExp(
  String.raw`<!--[\s\S]*?-->|<(style|script|textarea)\b${ATRIBUTOS}>[\s\S]*?<\/\1\s*>|<(\/?)([a-z][\w-]*)(${ATRIBUTOS})>`,
  'giu',
);
const SIN_CIERRE = /^(?:area|base|col|embed|hr|img|input|link|meta|source|track)$/iu;
const EN_LINEA =
  /^(?:a|abbr|b|bdi|bdo|br|cite|code|data|del|dfn|em|i|ins|kbd|label|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr)$/iu;

/** Parte un HTML en los bloques que van uno debajo de otro. Juntos vuelven a dar el mismo HTML. */
export function bloquesDe(html: string): readonly string[] {
  const bloques: string[] = [];
  let [desde, dentroDe] = [0, 0];
  for (const { 0: entera, 1: cruda, 2: barra, 3: nombre = '', 4: atributos = '', index } of html.matchAll(
    PIEZA,
  )) {
    if (entera.startsWith('<!--') || EN_LINEA.test(nombre)) continue;
    if (cruda === undefined && !SIN_CIERRE.test(nombre) && !atributos.endsWith('/')) {
      dentroDe += barra === '/' ? -1 : 1;
    }
    if (dentroDe > 0) continue;
    bloques.push(html.slice(desde, index + entera.length));
    desde = index + entera.length;
  }
  const resto = html.slice(desde);
  if (resto.trim() !== '') return [...bloques, resto];
  const ultimo = bloques.pop();
  return ultimo === undefined ? [] : [...bloques, ultimo + resto];
}

/** Palabras que caben en una línea de la columna de lectura, de media. */
const PALABRAS_POR_LINEA = 11;
/** Lo que tapa una hoja como mucho: cuanto menos, mejor se llena el final de una página. */
export const LINEAS_POR_HOJA = 6;

/** Cuántas líneas ocupa un bloque, a ojo: basta para repartir el papel. */
function lineasDe(bloque: string): number {
  const visible = bloque.replace(/<(style|script)\b[\s\S]*?<\/\1\s*>/giu, '');
  const programas = visible.match(/<pre\b[\s\S]*?<\/pre>/giu) ?? [];
  const deProgramas = programas.map((programa) => programa.split('\n').length + 1);
  const palabras = visible
    .replace(/<pre\b[\s\S]*?<\/pre>/giu, ' ')
    .replace(/<[^>]*>/gu, ' ')
    .split(/\s+/u)
    .filter((palabra) => palabra !== '').length;
  // Cada punto de una lista y cada fila de una tabla empiezan línea, aunque lleven una palabra.
  const filas = visible.match(/<(?:li|tr)\b/giu)?.length ?? 0;
  const deTexto = Math.max(Math.ceil(palabras / PALABRAS_POR_LINEA), filas);
  return deTexto + deProgramas.reduce((suma, lineas) => suma + lineas, 0);
}

export interface Tramo {
  readonly html: string;
  readonly lineas: number;
}

export function tramosDe(html: string): readonly Tramo[] {
  const tramos = bloquesDe(html).reduce<readonly Tramo[]>((hechos, bloque) => {
    const lineas = lineasDe(bloque);
    const ultimo = hechos.at(-1);
    // Lo que no ocupa nada, como una hoja de estilos, abre el tramo de lo que viene detrás.
    const cabe = ultimo !== undefined && lineas > 0 && ultimo.lineas + lineas <= LINEAS_POR_HOJA;
    if (ultimo === undefined || !(cabe || ultimo.lineas === 0)) return [...hechos, { html: bloque, lineas }];
    return [...hechos.slice(0, -1), { html: ultimo.html + bloque, lineas: ultimo.lineas + lineas }];
  }, []);
  // Si no viene nada detrás, como con el módulo de un componente que cierra el texto, va con lo de antes.
  const [penultimo, ultimo] = tramos.slice(-2);
  if (penultimo === undefined || ultimo?.lineas !== 0) return tramos;
  return [...tramos.slice(0, -2), { html: penultimo.html + ultimo.html, lineas: penultimo.lineas }];
}

/** Bloques con renglones, puntos o filas entre los que cabe un salto de página. Un dibujo o un componente no los tienen. */
const CON_RENGLONES = /^(?:p|ol|ul|dl|pre|table|blockquote)$/iu;
const CON_LISTADO = /^\s*<(?:figure|div)\b[^>]*\sclass="(?:codigo|salida|tabla)\b/iu;

function sePuedePartir(bloque: string): boolean {
  const etiqueta = /^\s*<([a-z][\w-]*)/iu.exec(bloque)?.[1];
  // Lo que no empieza por un bloque es texto suelto.
  if (etiqueta === undefined || EN_LINEA.test(etiqueta)) return true;
  return CON_RENGLONES.test(etiqueta) || CON_LISTADO.test(bloque);
}

/**
 * Si lo primero que tapa la solapa no cabe bajo una hoja y se puede partir entre dos páginas. Entonces no hay que
 * guardarle todo el sitio: la hoja tapa el principio, y el resto sigue donde haya página.
 */
export function empiezaLargo([primero]: readonly Tramo[]): boolean {
  if (primero === undefined || primero.lineas <= LINEAS_POR_HOJA) return false;
  const loQueSeLee = bloquesDe(primero.html).find((bloque) => lineasDe(bloque) > 0);
  return loQueSeLee !== undefined && sePuedePartir(loQueSeLee);
}

/**
 * En cuántos pliegues se recoge una hoja, como un acordeón. Van de dos en dos para que acabe plana contra
 * la página, y son de un par de líneas: un pliegue alto saldría demasiado hacia el lector al levantarse.
 */
export const plieguesDe = (lineas: number): number => 2 * Math.min(Math.max(Math.round(lineas / 4), 1), 6);
